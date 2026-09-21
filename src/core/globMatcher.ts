import * as path from 'path';

/**
 * Pure glob/gitignore matching. Deliberately free of any `vscode` import so it
 * can be unit tested directly -- the previous version of this logic lived in
 * `fileScanner.ts`, which imports `vscode` and therefore could not be loaded
 * under plain mocha. That is why a converter whose every pattern matched
 * nothing survived a green test run.
 */

/**
 * Convert a glob pattern to a regex source string.
 *
 * Written as a single left-to-right pass on purpose. The previous
 * implementation chained four `.replace()` calls, and each step corrupted the
 * output of the one before it: the double-star step emitted a non-capturing
 * group, the single-star step then ate that group's trailing star, and the
 * question-mark step rewrote the group's leading `?` into a dot. The result was
 * a malformed group that matched nothing, so every exclude pattern was a no-op
 * and build output was silently counted. A single pass cannot corrupt its own
 * output, because each construct is emitted exactly once, already escaped.
 *
 * Supported: double-star (any depth, including zero), single star (within one
 * segment), `?` (one non-separator char), and literal text. Separator is `/`.
 */
export function globToRegExpSource(pattern: string): string {
  let out = '';
  let i = 0;

  while (i < pattern.length) {
    const char = pattern[i];

    if (char === '*') {
      const isDoubleStar = pattern[i + 1] === '*';

      if (isDoubleStar) {
        // Double-star plus separator consumes the separator, so it can also
        // match zero directories: the pattern must match a top-level `dist`
        // just as well as a nested `a/b/dist`.
        if (pattern[i + 2] === '/') {
          out += '(?:[^/]*\\/)*';
          i += 3;
          continue;
        }
        // A trailing double-star matches anything left, separators included.
        out += '.*';
        i += 2;
        continue;
      }

      out += '[^/]*';
      i += 1;
      continue;
    }

    if (char === '?') {
      out += '[^/]';
      i += 1;
      continue;
    }

    // Everything else is a literal. Escaping here, inline, is what keeps a
    // later pass from ever seeing (and re-interpreting) an emitted metachar.
    out += char.replace(/[.+^${}()|[\]\\/-]/g, '\\$&');
    i += 1;
  }

  return out;
}

/**
 * Test a path against a glob, anchored to the whole relative path.
 */
export function matchesGlob(relativePath: string, pattern: string): boolean {
  try {
    return new RegExp('^' + globToRegExpSource(pattern) + '$').test(relativePath);
  } catch {
    return false;
  }
}

/**
 * Drop a trailing slash-double-star (or bare trailing slash) so a directory
 * pattern also matches the directory itself. A pattern describing the contents
 * of `dist` says nothing about `dist`, but the walker tests the directory
 * `app/dist` before descending -- without this the pattern cannot prune, and
 * the whole subtree gets walked and counted one file at a time.
 */
export function stripTrailingGlob(pattern: string): string {
  return pattern.replace(/\/\*\*$/, '').replace(/\/$/, '');
}

/**
 * Test a path against an exclude glob, treating a directory pattern as also
 * covering the directory entry itself.
 */
export function matchesExcludeGlob(relativePath: string, pattern: string): boolean {
  return (
    matchesGlob(relativePath, pattern) || matchesGlob(relativePath, stripTrailingGlob(pattern))
  );
}

/**
 * Check whether a relative path is ignored by a list of gitignore rules.
 *
 * Git applies every rule in order and the LAST match decides, which is what
 * lets `!keep.log` re-include a file an earlier rule ignored. The previous
 * version returned on the first match and escaped the `!` into the pattern, so
 * a negation could never fire at all.
 */
export function isIgnoredByRules(relativePath: string, ignorePatterns: string[]): boolean {
  let ignored = false;

  for (const rawPattern of ignorePatterns) {
    const isNegated = rawPattern.startsWith('!');
    const pattern = isNegated ? rawPattern.slice(1) : rawPattern;

    if (pattern === '') {
      continue;
    }

    // Handle common patterns first
    if (pattern === '**' || pattern === '**/*' || pattern === '*') {
      ignored = !isNegated;
      continue;
    }

    // A trailing slash means "directory only"; the subtree beneath it goes too.
    const core = pattern.endsWith('/') ? pattern.slice(0, -1) : pattern;
    const unrooted = core.replace(/^\//, '');

    // A pattern with no internal slash matches at any depth. Git treats a bare
    // `node_modules` as matching the entry itself AND everything under it --
    // the old code produced `(?:^|/)node_modules$`, which is false for
    // `node_modules/a/b.js`, so bare directory names silently ignored nothing.
    const isRooted = core.startsWith('/') || unrooted.includes('/');
    const prefix = isRooted ? '^' : '(?:^|.*/)';

    // Match the entry itself, or anything nested below it.
    const source = prefix + globToRegExpSource(unrooted) + '(?:/.*)?$';

    try {
      if (new RegExp(source).test(relativePath)) {
        ignored = !isNegated;
      }
    } catch (e) {
      // Invalid regex, skip this pattern
    }
  }

  return ignored;
}

/**
 * Normalise an absolute path to a `/`-separated path relative to `basePath`.
 */
export function toRelativePath(filePath: string, basePath: string): string {
  return path.relative(basePath, filePath).replace(/\\/g, '/');
}

import * as assert from 'assert';
import {
  globToRegExpSource,
  matchesGlob,
  matchesExcludeGlob,
  stripTrailingGlob,
  isIgnoredByRules
} from '../../../core/globMatcher';

/** The exclude patterns shipped as defaults in package.json. */
const DEFAULT_EXCLUDES = [
  '**/node_modules/**',
  '**/dist/**',
  '**/build/**',
  '**/.git/**',
  '**/*.min.js',
  '**/*.min.css',
  '**/*.map'
];

function isExcludedByDefaults(relativePath: string): boolean {
  return DEFAULT_EXCLUDES.some(pattern => matchesExcludeGlob(relativePath, pattern));
}

suite('globToRegExpSource', () => {
  test('emits a well-formed non-capturing group for double-star', () => {
    // The old replace-chain produced `(.:[^/][^/]*/)` here -- a malformed group
    // that matched nothing. Guard the exact shape, not just the behaviour.
    const source = globToRegExpSource('**/dist');
    assert.ok(!source.includes('(.:'), `group was corrupted: ${source}`);
    assert.ok(source.includes('(?:'), `expected a non-capturing group: ${source}`);
  });

  test('produces a compilable regex for every default exclude', () => {
    for (const pattern of DEFAULT_EXCLUDES) {
      assert.doesNotThrow(
        () => new RegExp('^' + globToRegExpSource(pattern) + '$'),
        `pattern did not compile: ${pattern}`
      );
    }
  });

  test('escapes regex metacharacters in literal text', () => {
    assert.ok(matchesGlob('a.b.js', 'a.b.js'));
    assert.ok(!matchesGlob('axbxjs', 'a.b.js'), 'dot must be literal, not "any char"');
  });
});

suite('matchesGlob', () => {
  test('single star stays within one path segment', () => {
    assert.ok(matchesGlob('a.js', '*.js'));
    assert.ok(!matchesGlob('src/a.js', '*.js'), 'single star must not cross a separator');
  });

  test('double-star matches zero or more directories', () => {
    assert.ok(matchesGlob('a.map', '**/*.map'), 'must match at the root');
    assert.ok(matchesGlob('src/a.map', '**/*.map'));
    assert.ok(matchesGlob('a/b/c/d.map', '**/*.map'));
  });

  test('question mark matches exactly one non-separator character', () => {
    assert.ok(matchesGlob('a.js', '?.js'));
    assert.ok(!matchesGlob('ab.js', '?.js'), 'must match exactly one character');
    assert.ok(!matchesGlob('/.js', '?.js'), 'must not match a separator');
  });

  test('returns false rather than throwing on a pathological pattern', () => {
    assert.doesNotThrow(() => matchesGlob('a.js', '['));
  });
});

suite('stripTrailingGlob', () => {
  test('drops a trailing slash-double-star', () => {
    assert.strictEqual(stripTrailingGlob('**/dist/**'), '**/dist');
  });

  test('drops a bare trailing slash', () => {
    assert.strictEqual(stripTrailingGlob('out/'), 'out');
  });

  test('leaves a file pattern untouched', () => {
    assert.strictEqual(stripTrailingGlob('**/*.map'), '**/*.map');
  });
});

suite('default exclude patterns', () => {
  // This is the regression that matters: every one of these used to be a no-op,
  // so build output and dependencies were silently counted.
  const shouldExclude = [
    'node_modules',
    'node_modules/x/y.js',
    'app/dist',
    'app/dist/a.js',
    'dist/main.js',
    'build/out.js',
    '.git/config',
    'src/a.min.js',
    'src/a.min.css',
    'src/a.js.map'
  ];

  const shouldKeep = [
    'src/index.ts',
    'src/components/Button.tsx',
    'app/backend/package.json',
    'README.md',
    'src/minified.ts'
  ];

  shouldExclude.forEach(p => {
    test(`excludes ${p}`, () => {
      assert.ok(isExcludedByDefaults(p), `${p} should have been excluded`);
    });
  });

  shouldKeep.forEach(p => {
    test(`keeps ${p}`, () => {
      assert.ok(!isExcludedByDefaults(p), `${p} should have been counted`);
    });
  });
});

suite('isIgnoredByRules', () => {
  test('a bare directory name ignores the whole subtree', () => {
    // Previously produced `(?:^|/)node_modules$`, false for any nested path.
    assert.ok(isIgnoredByRules('node_modules', ['node_modules']));
    assert.ok(isIgnoredByRules('node_modules/a/b.js', ['node_modules']));
  });

  test('a trailing-slash directory rule ignores its contents', () => {
    assert.ok(isIgnoredByRules('out/x.js', ['out/']));
  });

  test('an extension glob ignores matching files at any depth', () => {
    assert.ok(isIgnoredByRules('src/a.log', ['*.log']));
    assert.ok(isIgnoredByRules('a.log', ['*.log']));
  });

  test('negation re-includes a previously ignored file', () => {
    // The `!` used to be escaped into the pattern, so it could never fire.
    assert.ok(!isIgnoredByRules('keep.log', ['*.log', '!keep.log']));
  });

  test('negation does not leak to other files', () => {
    assert.ok(isIgnoredByRules('drop.log', ['*.log', '!keep.log']));
  });

  test('last matching rule wins', () => {
    assert.ok(isIgnoredByRules('a.log', ['*.log', '!a.log', '*.log']));
  });

  test('a rooted rule only matches at the top level', () => {
    assert.ok(isIgnoredByRules('dist/x.js', ['/dist']));
    assert.ok(!isIgnoredByRules('sub/dist/x.js', ['/dist']));
  });

  test('unrelated files are not ignored', () => {
    assert.ok(!isIgnoredByRules('src/index.ts', ['node_modules', '*.log', 'out/']));
  });

  test('an empty rule list ignores nothing', () => {
    assert.ok(!isIgnoredByRules('src/index.ts', []));
  });
});

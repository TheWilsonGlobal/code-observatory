import * as fs from 'fs';
import * as path from 'path';
import { FileCountResult, LanguageStats, SummaryStats, CountResult } from '../types';

/**
 * File extension to language ID mapping
 */
const EXTENSION_TO_LANGUAGE: Record<string, string> = {
  // JavaScript/TypeScript
  '.js': 'javascript',
  '.jsx': 'javascriptreact',
  '.mjs': 'javascript',
  '.cjs': 'javascript',
  '.ts': 'typescript',
  '.tsx': 'typescriptreact',
  '.mts': 'typescript',
  '.cts': 'typescript',

  // Python
  '.py': 'python',
  '.pyi': 'python',
  '.pyw': 'python',

  // Java
  '.java': 'java',

  // C/C++
  '.c': 'c',
  '.h': 'c',
  '.cpp': 'cpp',
  '.cc': 'cpp',
  '.cxx': 'cpp',
  '.hpp': 'cpp',
  '.hxx': 'cpp',

  // C#
  '.cs': 'csharp',

  // Go
  '.go': 'go',

  // Rust
  '.rs': 'rust',

  // PHP
  '.php': 'php',
  '.phtml': 'php',

  // Ruby
  '.rb': 'ruby',
  '.gemfile': 'ruby',
  '.rake': 'ruby',

  // Shell
  '.sh': 'shell',
  '.bash': 'bash',
  '.zsh': 'shell',
  '.fish': 'shell',

  // Web
  '.html': 'html',
  '.htm': 'html',
  '.xhtml': 'html',
  '.xml': 'xml',
  '.css': 'css',
  '.scss': 'scss',
  '.sass': 'sass',
  '.less': 'less',

  // Data
  '.json': 'json',
  '.jsonc': 'jsonc',
  '.yaml': 'yaml',
  '.yml': 'yaml',
  '.toml': 'toml',
  '.ini': 'ini',

  // SQL
  '.sql': 'sql',

  // Markdown
  '.md': 'markdown',
  '.markdown': 'markdown',

  // Other
  '.txt': 'plaintext',
  '.graphql': 'graphql',
  '.gql': 'graphql',
  '.dart': 'dart',
  '.kt': 'kotlin',
  '.kts': 'kotlin',
  '.swift': 'swift',
  '.scala': 'scala',
  '.lua': 'lua',
  '.r': 'r',
  '.tex': 'latex',
  '.vue': 'vue',
  '.svelte': 'svelte',
  '.astro': 'astro'
};

/**
 * Get language ID from file path using file extension mapping
 */
export function getLanguageId(filePath: string, excludeLanguages: Set<string>): string | null {
  const ext = path.extname(filePath).toLowerCase();
  const languageId = EXTENSION_TO_LANGUAGE[ext];

  if (!languageId) {
    return null;
  }

  if (excludeLanguages.has(languageId)) {
    return null;
  }

  return languageId;
}

/**
 * Parse comment patterns for a language
 */
interface CommentPatterns {
  singleLine?: string[];
  multiLine?: { start: string; end: string }[];
}

const LANGUAGE_PATTERNS: Record<string, CommentPatterns> = {
  javascript: {
    singleLine: ['//'],
    multiLine: [{ start: '/*', end: '*/' }]
  },
  typescript: {
    singleLine: ['//'],
    multiLine: [{ start: '/*', end: '*/' }]
  },
  python: {
    singleLine: ['#'],
    multiLine: [
      { start: '"""', end: '"""' },
      { start: "'''", end: "'''" }
    ]
  },
  java: {
    singleLine: ['//'],
    multiLine: [{ start: '/*', end: '*/' }]
  },
  c: {
    singleLine: ['//'],
    multiLine: [{ start: '/*', end: '*/' }]
  },
  cpp: {
    singleLine: ['//'],
    multiLine: [{ start: '/*', end: '*/' }]
  },
  csharp: {
    singleLine: ['//'],
    multiLine: [{ start: '/*', end: '*/' }]
  },
  go: {
    singleLine: ['//'],
    multiLine: [{ start: '/*', end: '*/' }]
  },
  rust: {
    singleLine: ['//'],
    multiLine: [{ start: '/*', end: '*/' }]
  },
  php: {
    singleLine: ['//', '#'],
    multiLine: [{ start: '/*', end: '*/' }]
  },
  ruby: {
    singleLine: ['#']
  },
  shell: {
    singleLine: ['#']
  },
  bash: {
    singleLine: ['#']
  },
  html: {
    multiLine: [{ start: '<!--', end: '-->' }]
  },
  xml: {
    multiLine: [{ start: '<!--', end: '-->' }]
  },
  css: {
    multiLine: [{ start: '/*', end: '*/' }]
  },
  scss: {
    singleLine: ['//'],
    multiLine: [{ start: '/*', end: '*/' }]
  },
  sql: {
    singleLine: ['--'],
    multiLine: [{ start: '/*', end: '*/' }]
  },
  yaml: {
    singleLine: ['#']
  },
  json: {}, // JSON has no comments
  markdown: {
    // Markdown is special - HTML comments count
    multiLine: [{ start: '<!--', end: '-->' }]
  }
};

/**
 * Get comment patterns for a language
 */
function getCommentPatterns(languageId: string): CommentPatterns {
  return LANGUAGE_PATTERNS[languageId.toLowerCase()] || {};
}

/**
 * Count lines in a single file
 */
export function countLinesInFile(filePath: string, languageId: string): FileCountResult {
  // Strip a leading UTF-8 BOM so it does not leak into the first line's content
  const content = fs.readFileSync(filePath, 'utf8').replace(/^\uFEFF/, '');
  const lines = content.split(/\r?\n/);

  // A newline-terminated file yields a trailing '' element that is not a real line.
  // Drop exactly one so files ending in genuine blank lines keep them.
  if (lines.length > 0 && lines[lines.length - 1] === '') {
    lines.pop();
  }

  let code = 0;
  let comment = 0;
  let blank = 0;

  const patterns = getCommentPatterns(languageId);
  const singleLinePrefixes = patterns.singleLine || [];
  const multiLinePatterns = patterns.multiLine || [];

  let inMultiLineComment = false;
  let multiLineStartIndex = -1;

  for (const line of lines) {
    const trimmed = line.trim();

    // Check for blank line
    if (trimmed === '') {
      blank++;
      continue;
    }

    // Check if we're in a multi-line comment
    if (inMultiLineComment) {
      comment++;
      const endIndex = trimmed.indexOf(multiLinePatterns[multiLineStartIndex].end);
      if (endIndex !== -1) {
        // Check if there's code after the comment ends
        const afterComment = trimmed
          .slice(endIndex + multiLinePatterns[multiLineStartIndex].end.length)
          .trim();
        if (afterComment !== '') {
          // Adjust: we counted as comment, but part is code
          comment--;
          code++;
        }
        inMultiLineComment = false;
        multiLineStartIndex = -1;
      }
      continue;
    }

    // Check for multi-line comment start
    let handled = false;
    for (let i = 0; i < multiLinePatterns.length; i++) {
      const pattern = multiLinePatterns[i];
      if (trimmed.startsWith(pattern.start)) {
        comment++;
        const afterStart = trimmed.slice(pattern.start.length);
        const endPos = afterStart.indexOf(pattern.end);
        if (endPos === -1) {
          inMultiLineComment = true;
          multiLineStartIndex = i;
        } else {
          // Multi-line comment ends on same line
          const afterComment = afterStart.slice(endPos + pattern.end.length).trim();
          if (afterComment !== '') {
            comment--;
            code++;
          }
        }
        // This line is fully accounted for; stop scanning patterns and
        // advance to the next line rather than falling through to the code branch.
        handled = true;
        break;
      }
    }

    if (handled) {
      continue;
    }

    // Check for single-line comments
    let isSingleLineComment = false;
    for (const prefix of singleLinePrefixes) {
      if (trimmed.startsWith(prefix)) {
        comment++;
        isSingleLineComment = true;
        break;
      }
    }

    if (!isSingleLineComment) {
      code++;
    }
  }

  return {
    path: filePath,
    languageId,
    code,
    comment,
    blank,
    total: lines.length
  };
}

/**
 * Aggregate file counts into language stats
 */
export function aggregateLanguageStats(fileResults: FileCountResult[]): LanguageStats[] {
  const languageMap = new Map<string, LanguageStats>();

  for (const result of fileResults) {
    let stats = languageMap.get(result.languageId);

    if (!stats) {
      stats = {
        language: result.languageId,
        files: 0,
        code: 0,
        comment: 0,
        blank: 0,
        total: 0
      };
      languageMap.set(result.languageId, stats);
    }

    stats.files++;
    stats.code += result.code;
    stats.comment += result.comment;
    stats.blank += result.blank;
    stats.total += result.total;
  }

  return Array.from(languageMap.values()).sort((a, b) => b.code - a.code);
}

/**
 * Calculate summary statistics
 */
export function calculateSummary(
  fileResults: FileCountResult[],
  languageStats: LanguageStats[]
): SummaryStats {
  return {
    totalFiles: fileResults.length,
    totalLines: languageStats.reduce((sum, lang) => sum + lang.total, 0),
    codeLines: languageStats.reduce((sum, lang) => sum + lang.code, 0),
    commentLines: languageStats.reduce((sum, lang) => sum + lang.comment, 0),
    blankLines: languageStats.reduce((sum, lang) => sum + lang.blank, 0)
  };
}

/**
 * Create a complete count result
 */
export function createCountResult(targetPath: string, fileResults: FileCountResult[]): CountResult {
  const languages = aggregateLanguageStats(fileResults);
  const summary = calculateSummary(fileResults, languages);

  return {
    timestamp: new Date(),
    path: targetPath,
    summary,
    languages,
    fileResults
  };
}

/**
 * Sort language stats by column
 */
export function sortLanguageStats(
  stats: LanguageStats[],
  column: string,
  order: 'asc' | 'desc'
): LanguageStats[] {
  const sorted = [...stats];
  sorted.sort((a, b) => {
    let comparison = 0;

    switch (column) {
      case 'language':
        comparison = a.language.localeCompare(b.language);
        break;
      case 'files':
        comparison = a.files - b.files;
        break;
      case 'code':
        comparison = a.code - b.code;
        break;
      case 'comment':
        comparison = a.comment - b.comment;
        break;
      case 'blank':
        comparison = a.blank - b.blank;
        break;
      case 'total':
        comparison = a.total - b.total;
        break;
      default:
        comparison = b.code - a.code;
    }

    return order === 'asc' ? comparison : -comparison;
  });

  return sorted;
}

/**
 * Filter language stats
 */
export function filterLanguageStats(
  stats: LanguageStats[],
  options: {
    languageFilter?: string;
    minFiles?: number;
    maxFiles?: number;
    minCodeLines?: number;
  }
): LanguageStats[] {
  return stats.filter(stat => {
    if (options.languageFilter) {
      const filter = options.languageFilter.toLowerCase();
      if (!stat.language.toLowerCase().includes(filter)) {
        return false;
      }
    }

    if (options.minFiles !== undefined && stat.files < options.minFiles) {
      return false;
    }

    if (options.maxFiles !== undefined && stat.files > options.maxFiles) {
      return false;
    }

    if (options.minCodeLines !== undefined && stat.code < options.minCodeLines) {
      return false;
    }

    return true;
  });
}

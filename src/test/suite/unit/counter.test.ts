import * as assert from 'assert';
import {
  aggregateLanguageStats,
  calculateSummary,
  sortLanguageStats,
  filterLanguageStats,
  createCountResult,
  getLanguageId
} from '../../../core/counter';
import { FileCountResult, LanguageStats } from '../../../types';

suite('Counter Unit Tests', () => {

  suite('getLanguageId', () => {
    test('should return correct language for JavaScript file', () => {
      const language = getLanguageId('/path/to/file.js', new Set<string>());
      assert.strictEqual(language, 'javascript');
    });

    test('should return correct language for TypeScript file', () => {
      const language = getLanguageId('/path/to/file.ts', new Set<string>());
      assert.strictEqual(language, 'typescript');
    });

    test('should return correct language for Python file', () => {
      const language = getLanguageId('/path/to/file.py', new Set<string>());
      assert.strictEqual(language, 'python');
    });

    test('should return null for unknown extension', () => {
      const language = getLanguageId('/path/to/file.unknown', new Set<string>());
      assert.strictEqual(language, null);
    });

    test('should return null for excluded language', () => {
      const excluded = new Set<string>(['javascript']);
      const language = getLanguageId('/path/to/file.js', excluded);
      assert.strictEqual(language, null);
    });

    test('should handle case-insensitive extensions', () => {
      const language = getLanguageId('/path/to/file.JS', new Set<string>());
      assert.strictEqual(language, 'javascript');
    });
  });

  suite('aggregateLanguageStats', () => {
    test('should aggregate single file result', () => {
      const fileResult: FileCountResult = {
        path: '/path/to/file.js',
        languageId: 'javascript',
        code: 100,
        comment: 20,
        blank: 10,
        total: 130
      };

      const result = aggregateLanguageStats([fileResult]);

      assert.strictEqual(result.length, 1);
      assert.strictEqual(result[0].language, 'javascript');
      assert.strictEqual(result[0].files, 1);
      assert.strictEqual(result[0].code, 100);
      assert.strictEqual(result[0].comment, 20);
      assert.strictEqual(result[0].blank, 10);
      assert.strictEqual(result[0].total, 130);
    });

    test('should aggregate multiple files of same language', () => {
      const fileResults: FileCountResult[] = [
        {
          path: '/path/to/file1.js',
          languageId: 'javascript',
          code: 100,
          comment: 20,
          blank: 10,
          total: 130
        },
        {
          path: '/path/to/file2.js',
          languageId: 'javascript',
          code: 50,
          comment: 10,
          blank: 5,
          total: 65
        }
      ];

      const result = aggregateLanguageStats(fileResults);

      assert.strictEqual(result.length, 1);
      assert.strictEqual(result[0].language, 'javascript');
      assert.strictEqual(result[0].files, 2);
      assert.strictEqual(result[0].code, 150);
      assert.strictEqual(result[0].comment, 30);
      assert.strictEqual(result[0].blank, 15);
      assert.strictEqual(result[0].total, 195);
    });

    test('should aggregate multiple languages separately', () => {
      const fileResults: FileCountResult[] = [
        {
          path: '/path/to/file.js',
          languageId: 'javascript',
          code: 100,
          comment: 20,
          blank: 10,
          total: 130
        },
        {
          path: '/path/to/file.py',
          languageId: 'python',
          code: 80,
          comment: 15,
          blank: 8,
          total: 103
        }
      ];

      const result = aggregateLanguageStats(fileResults);

      assert.strictEqual(result.length, 2);
      const js = result.find(r => r.language === 'javascript');
      const py = result.find(r => r.language === 'python');

      assert.strictEqual(js?.code, 100);
      assert.strictEqual(py?.code, 80);
    });

    test('should sort results by code lines descending', () => {
      const fileResults: FileCountResult[] = [
        {
          path: '/path/to/file.py',
          languageId: 'python',
          code: 80,
          comment: 15,
          blank: 8,
          total: 103
        },
        {
          path: '/path/to/file.js',
          languageId: 'javascript',
          code: 100,
          comment: 20,
          blank: 10,
          total: 130
        }
      ];

      const result = aggregateLanguageStats(fileResults);

      assert.strictEqual(result[0].language, 'javascript');
      assert.strictEqual(result[1].language, 'python');
    });

    test('should handle empty array', () => {
      const result = aggregateLanguageStats([]);
      assert.deepStrictEqual(result, []);
    });
  });

  suite('calculateSummary', () => {
    test('should calculate summary for single file', () => {
      const fileResults: FileCountResult[] = [
        {
          path: '/path/to/file.js',
          languageId: 'javascript',
          code: 100,
          comment: 20,
          blank: 10,
          total: 130
        }
      ];

      const languageStats = aggregateLanguageStats(fileResults);
      const summary = calculateSummary(fileResults, languageStats);

      assert.strictEqual(summary.totalFiles, 1);
      assert.strictEqual(summary.totalLines, 130);
      assert.strictEqual(summary.codeLines, 100);
      assert.strictEqual(summary.commentLines, 20);
      assert.strictEqual(summary.blankLines, 10);
    });

    test('should calculate summary for multiple files and languages', () => {
      const fileResults: FileCountResult[] = [
        {
          path: '/path/to/file.js',
          languageId: 'javascript',
          code: 100,
          comment: 20,
          blank: 10,
          total: 130
        },
        {
          path: '/path/to/file.py',
          languageId: 'python',
          code: 80,
          comment: 15,
          blank: 8,
          total: 103
        },
        {
          path: '/path/to/file2.js',
          languageId: 'javascript',
          code: 50,
          comment: 10,
          blank: 5,
          total: 65
        }
      ];

      const languageStats = aggregateLanguageStats(fileResults);
      const summary = calculateSummary(fileResults, languageStats);

      assert.strictEqual(summary.totalFiles, 3);
      assert.strictEqual(summary.totalLines, 298);
      assert.strictEqual(summary.codeLines, 230);
      assert.strictEqual(summary.commentLines, 45);
      assert.strictEqual(summary.blankLines, 23);
    });

    test('should handle empty results', () => {
      const summary = calculateSummary([], []);
      assert.strictEqual(summary.totalFiles, 0);
      assert.strictEqual(summary.totalLines, 0);
      assert.strictEqual(summary.codeLines, 0);
      assert.strictEqual(summary.commentLines, 0);
      assert.strictEqual(summary.blankLines, 0);
    });
  });

  suite('sortLanguageStats', () => {
    let baseStats: LanguageStats[];

    setup(() => {
      baseStats = [
        { language: 'javascript', files: 5, code: 100, comment: 20, blank: 10, total: 130 },
        { language: 'python', files: 3, code: 80, comment: 15, blank: 8, total: 103 },
        { language: 'typescript', files: 2, code: 200, comment: 30, blank: 12, total: 242 }
      ];
    });

    test('should sort by language name ascending', () => {
      const result = sortLanguageStats(baseStats, 'language', 'asc');
      assert.strictEqual(result[0].language, 'javascript');
      assert.strictEqual(result[1].language, 'python');
      assert.strictEqual(result[2].language, 'typescript');
    });

    test('should sort by language name descending', () => {
      const result = sortLanguageStats(baseStats, 'language', 'desc');
      assert.strictEqual(result[0].language, 'typescript');
      assert.strictEqual(result[1].language, 'python');
      assert.strictEqual(result[2].language, 'javascript');
    });

    test('should sort by files ascending', () => {
      const result = sortLanguageStats(baseStats, 'files', 'asc');
      assert.strictEqual(result[0].files, 2);
      assert.strictEqual(result[1].files, 3);
      assert.strictEqual(result[2].files, 5);
    });

    test('should sort by files descending', () => {
      const result = sortLanguageStats(baseStats, 'files', 'desc');
      assert.strictEqual(result[0].files, 5);
      assert.strictEqual(result[1].files, 3);
      assert.strictEqual(result[2].files, 2);
    });

    test('should sort by code lines ascending', () => {
      const result = sortLanguageStats(baseStats, 'code', 'asc');
      assert.strictEqual(result[0].code, 80);
      assert.strictEqual(result[1].code, 100);
      assert.strictEqual(result[2].code, 200);
    });

    test('should sort by code lines descending', () => {
      const result = sortLanguageStats(baseStats, 'code', 'desc');
      assert.strictEqual(result[0].code, 200);
      assert.strictEqual(result[1].code, 100);
      assert.strictEqual(result[2].code, 80);
    });

    test('should not mutate original array', () => {
      const original = [...baseStats];
      sortLanguageStats(baseStats, 'code', 'desc');
      assert.deepStrictEqual(baseStats, original);
    });
  });

  suite('filterLanguageStats', () => {
    let baseStats: LanguageStats[];

    setup(() => {
      baseStats = [
        { language: 'javascript', files: 5, code: 100, comment: 20, blank: 10, total: 130 },
        { language: 'python', files: 3, code: 80, comment: 15, blank: 8, total: 103 },
        { language: 'typescript', files: 2, code: 200, comment: 30, blank: 12, total: 242 },
        { language: 'java', files: 10, code: 50, comment: 5, blank: 3, total: 58 }
      ];
    });

    test('should filter by language name (case insensitive)', () => {
      const result = filterLanguageStats(baseStats, { languageFilter: 'script' });
      assert.strictEqual(result.length, 2);
      assert.ok(result.every((r: LanguageStats) => r.language.includes('script')));
    });

    test('should filter by minimum files', () => {
      const result = filterLanguageStats(baseStats, { minFiles: 4 });
      assert.strictEqual(result.length, 2);
      assert.ok(result.every((r: LanguageStats) => r.files >= 4));
    });

    test('should filter by maximum files', () => {
      const result = filterLanguageStats(baseStats, { maxFiles: 3 });
      assert.strictEqual(result.length, 2);
      assert.ok(result.every((r: LanguageStats) => r.files <= 3));
    });

    test('should filter by minimum code lines', () => {
      const result = filterLanguageStats(baseStats, { minCodeLines: 100 });
      assert.strictEqual(result.length, 2);
      assert.ok(result.every((r: LanguageStats) => r.code >= 100));
    });

    test('should combine multiple filters', () => {
      const result = filterLanguageStats(baseStats, {
        languageFilter: 'script',
        minCodeLines: 150
      });
      assert.strictEqual(result.length, 1);
      assert.strictEqual(result[0].language, 'typescript');
    });

    test('should return empty array when no matches', () => {
      const result = filterLanguageStats(baseStats, { languageFilter: 'ruby' });
      assert.strictEqual(result.length, 0);
    });

    test('should return all items when no filters provided', () => {
      const result = filterLanguageStats(baseStats, {});
      assert.strictEqual(result.length, 4);
    });
  });

  suite('createCountResult', () => {
    test('should create complete count result', () => {
      const fileResults: FileCountResult[] = [
        {
          path: '/path/to/file.js',
          languageId: 'javascript',
          code: 100,
          comment: 20,
          blank: 10,
          total: 130
        }
      ];

      const result = createCountResult('/test/path', fileResults);

      assert.ok(result.timestamp instanceof Date);
      assert.strictEqual(result.path, '/test/path');
      assert.ok(result.summary);
      assert.ok(result.languages);
      assert.strictEqual(result.languages.length, 1);
      assert.strictEqual(result.summary.totalFiles, 1);
    });

    test('should handle empty file results', () => {
      const result = createCountResult('/test/path', []);

      assert.ok(result.timestamp instanceof Date);
      assert.strictEqual(result.path, '/test/path');
      assert.strictEqual(result.summary.totalFiles, 0);
      assert.strictEqual(result.languages.length, 0);
    });
  });
});

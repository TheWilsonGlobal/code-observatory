import * as assert from 'assert';
import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';
import { countLinesInFile } from '../../../core/counter';
import { FileCountResult } from '../../../types';

suite('countLinesInFile Unit Tests', () => {
  let tempDir: string;

  setup(() => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'code-observatory-lines-'));
  });

  teardown(() => {
    if (fs.existsSync(tempDir)) {
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  });

  /**
   * Write content verbatim (no encoding transforms) and count it.
   */
  const count = (fileName: string, content: string, languageId: string): FileCountResult => {
    const filePath = path.join(tempDir, fileName);
    fs.writeFileSync(filePath, content, 'utf8');
    return countLinesInFile(filePath, languageId);
  };

  const assertInvariant = (result: FileCountResult): void => {
    assert.strictEqual(
      result.code + result.comment + result.blank,
      result.total,
      `expected code(${result.code}) + comment(${result.comment}) + blank(${result.blank}) to equal total(${result.total})`
    );
  };

  suite('block comment opening and closing on one line', () => {
    test('should count a lone block comment once, as a comment', () => {
      const result = count('only-comment.js', '/* only comment */\n', 'javascript');

      assert.strictEqual(result.comment, 1);
      assert.strictEqual(result.code, 0);
      assert.strictEqual(result.blank, 0);
      assert.strictEqual(result.total, 1);
      assertInvariant(result);
    });

    test('should count a block comment followed by code once, as code', () => {
      const result = count('comment-then-code.js', '/* c */ let x = 1;\n', 'javascript');

      assert.strictEqual(result.code, 1);
      assert.strictEqual(result.comment, 0);
      assert.strictEqual(result.blank, 0);
      assert.strictEqual(result.total, 1);
      assertInvariant(result);
    });

    test('should not double-count consecutive single-line block comments', () => {
      const result = count('many-comments.js', '/* a */\n/* b */\n/* c */\n', 'javascript');

      assert.strictEqual(result.comment, 3);
      assert.strictEqual(result.code, 0);
      assert.strictEqual(result.total, 3);
      assertInvariant(result);
    });

    test('should still track block comments spanning multiple lines', () => {
      const result = count('block.js', '/*\n * doc\n */\nlet x = 1;\n', 'javascript');

      assert.strictEqual(result.comment, 3);
      assert.strictEqual(result.code, 1);
      assert.strictEqual(result.total, 4);
      assertInvariant(result);
    });
  });

  suite('trailing newline handling', () => {
    test('should report an empty file as entirely empty', () => {
      const result = count('empty.js', '', 'javascript');

      assert.strictEqual(result.total, 0);
      assert.strictEqual(result.code, 0);
      assert.strictEqual(result.comment, 0);
      assert.strictEqual(result.blank, 0);
      assertInvariant(result);
    });

    test('should not invent a blank line for a newline-terminated file', () => {
      const result = count('terminated.js', 'let x = 1;\n', 'javascript');

      assert.strictEqual(result.code, 1);
      assert.strictEqual(result.blank, 0);
      assert.strictEqual(result.total, 1);
      assertInvariant(result);
    });

    test('should count a file with no trailing newline', () => {
      const result = count('no-trailing-newline.js', 'let x = 1;', 'javascript');

      assert.strictEqual(result.code, 1);
      assert.strictEqual(result.blank, 0);
      assert.strictEqual(result.total, 1);
      assertInvariant(result);
    });

    test('should preserve genuine trailing blank lines', () => {
      // One terminator ends the code line; the three that follow are real blank
      // lines, and only the final split artefact should be dropped.
      const result = count('multi-trailing-blanks.js', 'let x = 1;\n\n\n\n', 'javascript');

      assert.strictEqual(result.code, 1);
      assert.strictEqual(result.blank, 3);
      assert.strictEqual(result.total, 4);
      assertInvariant(result);
    });

    test('should preserve a single trailing blank line', () => {
      const result = count('one-trailing-blank.js', 'let x = 1;\n\n', 'javascript');

      assert.strictEqual(result.code, 1);
      assert.strictEqual(result.blank, 1);
      assert.strictEqual(result.total, 2);
      assertInvariant(result);
    });
  });

  suite('line ending and encoding handling', () => {
    test('should handle CRLF input', () => {
      const result = count('crlf.js', '// c\r\nlet x = 1;\r\n\r\n', 'javascript');

      assert.strictEqual(result.comment, 1);
      assert.strictEqual(result.code, 1);
      assert.strictEqual(result.blank, 1);
      assert.strictEqual(result.total, 3);
      assertInvariant(result);
    });

    test('should count CRLF and LF files identically', () => {
      const lf = count('endings-lf.js', '// c\nlet x = 1;\n', 'javascript');
      const crlf = count('endings-crlf.js', '// c\r\nlet x = 1;\r\n', 'javascript');

      assert.strictEqual(crlf.code, lf.code);
      assert.strictEqual(crlf.comment, lf.comment);
      assert.strictEqual(crlf.blank, lf.blank);
      assert.strictEqual(crlf.total, lf.total);
    });

    test('should strip a leading BOM so the first line classifies correctly', () => {
      const result = count('bom.js', '\uFEFF// c\nlet x = 1;\n', 'javascript');

      // Without stripping, the BOM prefixes '//' and the first line counts as code.
      assert.strictEqual(result.comment, 1);
      assert.strictEqual(result.code, 1);
      assert.strictEqual(result.total, 2);
      assertInvariant(result);
    });
  });

  suite('code + comment + blank === total invariant', () => {
    const cases: { name: string; file: string; content: string; language: string }[] = [
      { name: 'lone block comment', file: 'i1.js', content: '/* c */\n', language: 'javascript' },
      {
        name: 'block comment then code',
        file: 'i2.js',
        content: '/* c */ let x = 1;\n',
        language: 'javascript'
      },
      { name: 'empty file', file: 'i3.js', content: '', language: 'javascript' },
      { name: 'only blank lines', file: 'i4.js', content: '\n\n\n', language: 'javascript' },
      {
        name: 'mixed javascript',
        file: 'i5.js',
        content: '// lead\n\nfunction f() {\n  /* inner */\n  return 1;\n}\n\n/*\n multi\n*/\n',
        language: 'javascript'
      },
      {
        name: 'unterminated block comment',
        file: 'i6.js',
        content: '/* never closed\nstill comment\n',
        language: 'javascript'
      },
      {
        name: 'python docstring',
        file: 'i7.py',
        content: '"""\ndoc\n"""\nx = 1\n\n',
        language: 'python'
      },
      {
        name: 'html comment',
        file: 'i8.html',
        content: '<!-- c -->\n<div></div>\n',
        language: 'html'
      },
      {
        name: 'language without comment patterns',
        file: 'i9.json',
        content: '{\n  "a": 1\n}\n',
        language: 'json'
      },
      { name: 'no trailing newline', file: 'i10.js', content: 'let x = 1;', language: 'javascript' }
    ];

    for (const testCase of cases) {
      test(`should hold for ${testCase.name}`, () => {
        const result = count(testCase.file, testCase.content, testCase.language);
        assertInvariant(result);
      });
    }
  });
});

import * as assert from 'assert';
import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';
import { countLinesInFile } from '../../../core/counter';

suite('Counter Integration Tests', () => {
  let tempDir: string;

  setup(() => {
    // Create a temporary directory for test files
    tempDir = path.join(os.tmpdir(), 'code-observatory-test-' + Date.now());
    fs.mkdirSync(tempDir, { recursive: true });
  });

  teardown(() => {
    // Clean up temp directory
    if (fs.existsSync(tempDir)) {
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  });

  suite('countLinesInFile - JavaScript', () => {
    test('should count simple JavaScript file', () => {
      const testFile = path.join(tempDir, 'test.js');
      fs.writeFileSync(
        testFile,
        `
// This is a comment
function hello() {
  console.log("Hello, world!");
  return 42;
}
`,
        'utf8'
      );

      const result = countLinesInFile(testFile, 'javascript');

      assert.strictEqual(result.path, testFile);
      assert.strictEqual(result.languageId, 'javascript');
      assert.strictEqual(result.code, 4);
      assert.strictEqual(result.comment, 1);
      assert.strictEqual(result.blank, 1);
      assert.strictEqual(result.total, 6);
    });

    test('should handle empty file', () => {
      const testFile = path.join(tempDir, 'empty.js');
      fs.writeFileSync(testFile, '', 'utf8');

      const result = countLinesInFile(testFile, 'javascript');

      assert.strictEqual(result.code, 0);
      assert.strictEqual(result.comment, 0);
      assert.strictEqual(result.blank, 0);
      assert.strictEqual(result.total, 0);
    });

    test('should handle file with only blank lines', () => {
      const testFile = path.join(tempDir, 'blank.js');
      fs.writeFileSync(testFile, '\n\n\n', 'utf8');

      const result = countLinesInFile(testFile, 'javascript');

      assert.strictEqual(result.code, 0);
      assert.strictEqual(result.comment, 0);
      assert.strictEqual(result.blank, 3);
    });
  });

  suite('countLinesInFile - Python', () => {
    test('should count Python file with hash comments', () => {
      const testFile = path.join(tempDir, 'test.py');
      fs.writeFileSync(
        testFile,
        `
# This is a comment
def hello():
    print("Hello, world!")
    return 42
`,
        'utf8'
      );

      const result = countLinesInFile(testFile, 'python');

      assert.strictEqual(result.code, 3);
      assert.strictEqual(result.comment, 1);
      assert.strictEqual(result.blank, 1);
    });

    test('should count Python file with triple-quoted strings as comments', () => {
      const testFile = path.join(tempDir, 'docstring.py');
      fs.writeFileSync(
        testFile,
        `"""
This is a docstring
"""
def hello():
    return 42
`,
        'utf8'
      );

      const result = countLinesInFile(testFile, 'python');

      assert.strictEqual(result.code, 2);
      assert.strictEqual(result.comment, 3);
      assert.strictEqual(result.blank, 0);
    });
  });

  suite('countLinesInFile - HTML', () => {
    test('should count HTML file with HTML comments', () => {
      const testFile = path.join(tempDir, 'test.html');
      fs.writeFileSync(
        testFile,
        `
<!DOCTYPE html>
<!-- This is a comment -->
<html>
<body>
    <h1>Hello</h1>
</body>
</html>
`,
        'utf8'
      );

      const result = countLinesInFile(testFile, 'html');

      assert.strictEqual(result.code, 6);
      assert.strictEqual(result.comment, 1);
      assert.strictEqual(result.blank, 1);
    });
  });

  suite('countLinesInFile - CSS', () => {
    test('should count CSS file with block comments', () => {
      const testFile = path.join(tempDir, 'test.css');
      fs.writeFileSync(
        testFile,
        `
/* This is a comment */
body {
    margin: 0;
    padding: 0;
}
`,
        'utf8'
      );

      const result = countLinesInFile(testFile, 'css');

      assert.strictEqual(result.code, 4);
      assert.strictEqual(result.comment, 1);
      assert.strictEqual(result.blank, 1);
    });
  });

  suite('countLinesInFile - SQL', () => {
    test('should count SQL file with -- comments', () => {
      const testFile = path.join(tempDir, 'test.sql');
      fs.writeFileSync(
        testFile,
        `
-- This is a comment
SELECT * FROM users
WHERE active = true;
`,
        'utf8'
      );

      const result = countLinesInFile(testFile, 'sql');

      assert.strictEqual(result.code, 2);
      assert.strictEqual(result.comment, 1);
      assert.strictEqual(result.blank, 1);
    });
  });

  suite('countLinesInFile - JSON', () => {
    test('should count JSON file (no comments)', () => {
      const testFile = path.join(tempDir, 'test.json');
      fs.writeFileSync(
        testFile,
        `{
  "name": "test",
  "value": 42
}
`,
        'utf8'
      );

      const result = countLinesInFile(testFile, 'json');

      assert.strictEqual(result.code, 4);
      assert.strictEqual(result.comment, 0);
      assert.strictEqual(result.blank, 0);
    });
  });

  suite('countLinesInFile - TypeScript', () => {
    test('should count TypeScript file like JavaScript', () => {
      const testFile = path.join(tempDir, 'test.ts');
      fs.writeFileSync(
        testFile,
        `
// TypeScript comment
interface User {
  name: string;
  age: number;
}
`,
        'utf8'
      );

      const result = countLinesInFile(testFile, 'typescript');

      assert.strictEqual(result.code, 4);
      assert.strictEqual(result.comment, 1);
      assert.strictEqual(result.blank, 1);
    });
  });

  suite('countLinesInFile - Go', () => {
    test('should count Go file with C-style comments', () => {
      const testFile = path.join(tempDir, 'test.go');
      fs.writeFileSync(
        testFile,
        `
// Package comment
package main

import "fmt"

func main() {
    fmt.Println("Hello")
}
`,
        'utf8'
      );

      const result = countLinesInFile(testFile, 'go');

      assert.strictEqual(result.code, 5);
      assert.strictEqual(result.comment, 1);
      assert.strictEqual(result.blank, 3);
    });
  });

  suite('countLinesInFile - Ruby', () => {
    test('should count Ruby file with # comments', () => {
      const testFile = path.join(tempDir, 'test.rb');
      fs.writeFileSync(
        testFile,
        `
# Ruby comment
def hello
  puts "Hello"
  return 42
end
`,
        'utf8'
      );

      const result = countLinesInFile(testFile, 'ruby');

      assert.strictEqual(result.code, 4);
      assert.strictEqual(result.comment, 1);
      assert.strictEqual(result.blank, 1);
    });
  });

  suite('countLinesInFile - Shell/Bash', () => {
    test('should count shell script with # comments', () => {
      const testFile = path.join(tempDir, 'test.sh');
      fs.writeFileSync(
        testFile,
        `#!/bin/bash
# Shell script comment
echo "Hello"
`,
        'utf8'
      );

      const result = countLinesInFile(testFile, 'shell');

      // The shebang line is counted as code (not a comment)
      assert.strictEqual(result.code, 1);
      assert.strictEqual(result.comment, 2);
      assert.strictEqual(result.blank, 0);
    });
  });

  suite('countLinesInFile - YAML', () => {
    test('should count YAML file with # comments', () => {
      const testFile = path.join(tempDir, 'test.yaml');
      fs.writeFileSync(
        testFile,
        `
# YAML configuration
name: test
value: 42
`,
        'utf8'
      );

      const result = countLinesInFile(testFile, 'yaml');

      assert.strictEqual(result.code, 2);
      assert.strictEqual(result.comment, 1);
      assert.strictEqual(result.blank, 1);
    });
  });

  suite('countLinesInFile - Markdown', () => {
    test('should count Markdown with HTML comments', () => {
      const testFile = path.join(tempDir, 'test.md');
      fs.writeFileSync(
        testFile,
        `
# Heading

<!-- HTML comment -->
Some content
`,
        'utf8'
      );

      const result = countLinesInFile(testFile, 'markdown');

      assert.strictEqual(result.code, 2);
      assert.strictEqual(result.comment, 1);
      assert.strictEqual(result.blank, 2);
    });
  });

  suite('countLinesInFile - SCSS', () => {
    test('should count SCSS with both comment styles', () => {
      const testFile = path.join(tempDir, 'test.scss');
      fs.writeFileSync(
        testFile,
        `
// Single line comment
$color: red;

.container {
    color: $color;
}
`,
        'utf8'
      );

      const result = countLinesInFile(testFile, 'scss');

      assert.strictEqual(result.code, 4);
      assert.strictEqual(result.comment, 1);
      assert.strictEqual(result.blank, 2);
    });
  });

  suite('countLinesInFile - PHP', () => {
    test('should count PHP with // and # comments', () => {
      const testFile = path.join(tempDir, 'test.php');
      fs.writeFileSync(
        testFile,
        `
<?php
// PHP comment
# Another comment
$x = 5;
echo $x;
?>
`,
        'utf8'
      );

      const result = countLinesInFile(testFile, 'php');

      assert.strictEqual(result.code, 4);
      assert.strictEqual(result.comment, 2);
      assert.strictEqual(result.blank, 1);
    });
  });
});

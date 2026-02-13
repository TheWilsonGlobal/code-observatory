import * as vscode from 'vscode';
import * as fs from 'fs';
import * as path from 'path';
import { getLanguageId, countLinesInFile, createCountResult } from './counter';
import { ExtensionConfig, CountResult, FileCountResult } from '../types';

/**
 * Parse gitignore file and return ignore patterns
 */
function parseGitignore(gitignorePath: string): string[] {
  if (!fs.existsSync(gitignorePath)) {
    return [];
  }

  const content = fs.readFileSync(gitignorePath, 'utf8');
  const patterns: string[] = [];

  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    // Skip empty lines and comments
    if (trimmed === '' || trimmed.startsWith('#')) {
      continue;
    }
    patterns.push(trimmed);
  }

  return patterns;
}

/**
 * Check if a file path matches any ignore pattern
 */
function matchesIgnorePattern(
  filePath: string,
  ignorePatterns: string[],
  basePath: string
): boolean {
  const relativePath = path.relative(basePath, filePath).replace(/\\/g, '/');

  for (const pattern of ignorePatterns) {
    // Handle common patterns first
    if (pattern === '**' || pattern === '**/*' || pattern === '*') {
      return true; // Exclude everything
    }

    // Convert gitignore pattern to regex
    let regexPattern = pattern
      .replace(/[.+^${}()|[\]\\]/g, '\\$&')
      .replace(/\*\//g, '(?:[^/]*/)*')
      .replace(/\*/g, '[^/]*')
      .replace(/\?/g, '.');

    // Handle directory patterns (ending with /)
    if (pattern.endsWith('/')) {
      regexPattern += '.*';
    }

    // Handle patterns starting with / (anchor to beginning)
    if (pattern.startsWith('/')) {
      regexPattern = '^' + regexPattern.slice(1);
    } else {
      // Pattern can match at any level
      regexPattern = '(?:^|/)' + regexPattern;
    }

    // Anchor to end
    regexPattern += '$';

    try {
      const regex = new RegExp(regexPattern);
      if (regex.test(relativePath)) {
        return true;
      }
    } catch (e) {
      // Invalid regex, skip this pattern
    }
  }

  return false;
}

/**
 * Check if a file should be excluded based on configuration
 */
function shouldExcludeFile(
  filePath: string,
  basePath: string,
  config: ExtensionConfig,
  gitignorePatterns: string[]
): boolean {
  const relativePath = path.relative(basePath, filePath).replace(/\\/g, '/');

  // Check include patterns first - files must match at least one include pattern
  const isIncluded = config.include.some(pattern => {
    // Handle common patterns first for performance
    if (pattern === '**/*' || pattern === '**') {
      return true; // Match everything
    }

    // Convert glob pattern to regex
    let regexPattern = pattern
      // Escape regex special characters except * and ?
      .replace(/[.+^${}()|[\]\\]/g, '\\$&')
      // Convert **/ to (?:[^/]*/)*
      .replace(/\*\//g, '(?:[^/]*/)*')
      // Convert * to [^/]*
      .replace(/\*/g, '[^/]*')
      // Convert ? to .
      .replace(/\?/g, '.');
    // Anchor to match full path
    regexPattern = `^${regexPattern}$`;
    try {
      return new RegExp(regexPattern).test(relativePath);
    } catch {
      return false;
    }
  });

  if (!isIncluded) {
    return true;
  }

  // Check exclude patterns - files matching any exclude pattern are excluded
  const isExcluded = config.exclude.some(pattern => {
    // Handle common patterns first for performance
    if (pattern === '**/*' || pattern === '**') {
      return true; // Exclude everything
    }

    let regexPattern = pattern
      .replace(/[.+^${}()|[\]\\]/g, '\\$&')
      .replace(/\*\//g, '(?:[^/]*/)*')
      .replace(/\*/g, '[^/]*')
      .replace(/\?/g, '.');
    regexPattern = `^${regexPattern}$`;
    try {
      return new RegExp(regexPattern).test(relativePath);
    } catch {
      return false;
    }
  });

  if (isExcluded) {
    return true;
  }

  // Check gitignore patterns
  if (config.useGitignore && gitignorePatterns.length > 0) {
    if (matchesIgnorePattern(filePath, gitignorePatterns, basePath)) {
      return true;
    }
  }

  return false;
}

/**
 * Find all files in a directory recursively
 */
async function findFiles(
  dirPath: string,
  basePath: string,
  config: ExtensionConfig,
  gitignorePatterns: string[],
  maxFiles: number
): Promise<string[]> {
  const files: string[] = [];
  let count = 0;

  async function walk(currentPath: string): Promise<void> {
    if (count >= maxFiles) {
      return;
    }

    try {
      const entries = fs.readdirSync(currentPath, { withFileTypes: true });

      for (const entry of entries) {
        if (count >= maxFiles) {
          break;
        }

        const fullPath = path.join(currentPath, entry.name);

        if (entry.isDirectory()) {
          // Skip .git, node_modules, etc.
          if (entry.name === '.git' || entry.name === 'node_modules') {
            continue;
          }

          // Check if directory should be excluded
          if (shouldExcludeFile(fullPath, basePath, config, gitignorePatterns)) {
            continue;
          }

          await walk(fullPath);
        } else if (entry.isFile()) {
          // Check if file should be excluded
          if (shouldExcludeFile(fullPath, basePath, config, gitignorePatterns)) {
            continue;
          }

          files.push(fullPath);
          count++;
        }
      }
    } catch (error) {
      // Skip directories we can't read
    }
  }

  await walk(dirPath);
  return files;
}

/**
 * Count lines in all files in a directory
 */
export async function countDirectory(
  dirPath: string,
  config: ExtensionConfig,
  progress?: vscode.Progress<{ message: string }>,
  token?: vscode.CancellationToken
): Promise<CountResult> {
  const gitignorePatterns: string[] = [];

  // Load gitignore if enabled
  if (config.useGitignore) {
    const gitignorePath = path.join(dirPath, '.gitignore');
    if (fs.existsSync(gitignorePath)) {
      const patterns = parseGitignore(gitignorePath);
      gitignorePatterns.push(...patterns);
    }

    // Also check parent directories for gitignore
    let currentDir = path.dirname(dirPath);
    const rootDir = path.parse(dirPath).root;
    while (currentDir !== rootDir) {
      const parentGitignore = path.join(currentDir, '.gitignore');
      if (fs.existsSync(parentGitignore)) {
        const patterns = parseGitignore(parentGitignore);
        gitignorePatterns.push(...patterns);
      }
      currentDir = path.dirname(currentDir);
    }
  }

  // Find all files
  if (progress) {
    progress.report({ message: 'Finding files...' });
  }

  const filePaths = await findFiles(
    dirPath,
    dirPath,
    config,
    gitignorePatterns,
    config.maxFindFiles
  );

  if (token?.isCancellationRequested) {
    throw new Error('Operation cancelled');
  }

  // Count lines in each file
  const fileResults: FileCountResult[] = [];
  const unsupportedLanguages = new Set<string>();

  for (let i = 0; i < filePaths.length; i++) {
    if (token?.isCancellationRequested) {
      throw new Error('Operation cancelled');
    }

    const filePath = filePaths[i];

    if (progress) {
      progress.report({
        message: `Counting ${i + 1}/${filePaths.length}: ${path.basename(filePath)}`
      });
    }

    const languageId = getLanguageId(filePath, new Set<string>());

    if (!languageId) {
      if (!config.ignoreUnsupportedLanguages) {
        unsupportedLanguages.add(path.extname(filePath));
      }
      continue;
    }

    try {
      const result = countLinesInFile(filePath, languageId);
      fileResults.push(result);
    } catch (error) {
      // Skip files that can't be read
    }
  }

  // Warn about unsupported file types if any
  if (unsupportedLanguages.size > 0 && !config.ignoreUnsupportedLanguages) {
    const message = `The following file types were not recognized: ${Array.from(unsupportedLanguages).join(', ')}`;
    vscode.window.showWarningMessage(message);
  }

  return createCountResult(dirPath, fileResults);
}

/**
 * Count lines in the entire workspace
 */
export async function countWorkspace(
  config: ExtensionConfig,
  progress?: vscode.Progress<{ message: string }>,
  token?: vscode.CancellationToken
): Promise<CountResult> {
  if (!vscode.workspace.workspaceFolders) {
    throw new Error('No workspace folder is open');
  }

  const workspacePath = vscode.workspace.workspaceFolders[0].uri.fsPath;
  return countDirectory(workspacePath, config, progress, token);
}

/**
 * Count lines in the current file
 */
export function countCurrentFile(): FileCountResult | null {
  const activeEditor = vscode.window.activeTextEditor;

  if (!activeEditor) {
    return null;
  }

  const filePath = activeEditor.document.uri.fsPath;
  const languageId = activeEditor.document.languageId;

  if (!languageId || languageId === 'plaintext') {
    return null;
  }

  try {
    return countLinesInFile(filePath, languageId);
  } catch (error) {
    return null;
  }
}

/**
 * Count lines in selected text
 */
export function countSelectedText(): {
  code: number;
  comment: number;
  blank: number;
  total: number;
} | null {
  const activeEditor = vscode.window.activeTextEditor;

  if (!activeEditor || activeEditor.selection.isEmpty) {
    return null;
  }

  const selection = activeEditor.selection;
  const text = activeEditor.document.getText(selection);
  const lines = text.split(/\r?\n/);

  let code = 0;
  let comment = 0;
  let blank = 0;

  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed === '') {
      blank++;
    } else if (trimmed.startsWith('//') || trimmed.startsWith('#')) {
      comment++;
    } else {
      code++;
    }
  }

  return { code, comment, blank, total: lines.length };
}

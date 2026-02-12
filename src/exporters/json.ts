import * as vscode from 'vscode';
import * as fs from 'fs';
import * as path from 'path';
import { CountResult } from '../types';
import { sortLanguageStats } from '../core/counter';

/**
 * Generate JSON report for count results
 */
export function generateJSONReport(
  result: CountResult,
  sortColumn?: string,
  sortOrder?: 'asc' | 'desc'
): string {
  let languages = result.languages;

  // Apply sorting if specified
  if (sortColumn) {
    languages = sortLanguageStats(languages, sortColumn, sortOrder || 'desc');
  }

  const report = {
    metadata: {
      generatedAt: result.timestamp.toISOString(),
      path: result.path,
      version: '1.0.0'
    },
    summary: result.summary,
    languages: languages.map(lang => ({
      language: lang.language,
      files: lang.files,
      code: lang.code,
      comment: lang.comment,
      blank: lang.blank,
      total: lang.total
    }))
  };

  return JSON.stringify(report, null, 2);
}

/**
 * Export count result to JSON file
 */
export async function exportToJSON(
  result: CountResult,
  outputPath: string,
  sortColumn?: string,
  sortOrder?: 'asc' | 'desc'
): Promise<void> {
  const json = generateJSONReport(result, sortColumn, sortOrder);

  // Ensure output directory exists
  const outputDir = path.dirname(outputPath);
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }

  fs.writeFileSync(outputPath, json, 'utf8');

  // Show notification with option to open file
  const openAction = 'Open File';
  const selection = await vscode.window.showInformationMessage(
    `Report exported to: ${outputPath}`,
    openAction
  );

  if (selection === openAction) {
    const uri = vscode.Uri.file(outputPath);
    await vscode.commands.executeCommand('vscode.open', uri);
  }
}

/**
 * Generate JSON report for diff comparison
 */
export function generateDiffJSONReport(
  before: CountResult,
  after: CountResult,
  sortColumn?: string,
  sortOrder?: 'asc' | 'desc'
): string {
  let languages = after.languages;

  // Apply sorting if specified
  if (sortColumn) {
    languages = sortLanguageStats(languages, sortColumn, sortOrder || 'desc');
  }

  const beforeMap = new Map(before.languages.map(l => [l.language, l]));

  const report = {
    metadata: {
      generatedAt: new Date().toISOString(),
      beforePath: before.path,
      afterPath: after.path,
      beforeTimestamp: before.timestamp.toISOString(),
      afterTimestamp: after.timestamp.toISOString(),
      version: '1.0.0'
    },
    summary: {
      before: before.summary,
      after: after.summary,
      changes: {
        totalFiles: after.summary.totalFiles - before.summary.totalFiles,
        totalLines: after.summary.totalLines - before.summary.totalLines,
        codeLines: after.summary.codeLines - before.summary.codeLines,
        commentLines: after.summary.commentLines - before.summary.commentLines,
        blankLines: after.summary.blankLines - before.summary.blankLines
      }
    },
    languages: languages.map(lang => {
      const beforeLang = beforeMap.get(lang.language);
      return {
        language: lang.language,
        before: beforeLang
          ? {
              files: beforeLang.files,
              code: beforeLang.code,
              comment: beforeLang.comment,
              blank: beforeLang.blank,
              total: beforeLang.total
            }
          : null,
        after: {
          files: lang.files,
          code: lang.code,
          comment: lang.comment,
          blank: lang.blank,
          total: lang.total
        },
        changes: beforeLang
          ? {
              files: lang.files - beforeLang.files,
              code: lang.code - beforeLang.code,
              comment: lang.comment - beforeLang.comment,
              blank: lang.blank - beforeLang.blank,
              total: lang.total - beforeLang.total
            }
          : null
      };
    })
  };

  return JSON.stringify(report, null, 2);
}

/**
 * Export diff comparison to JSON file
 */
export async function exportDiffToJSON(
  before: CountResult,
  after: CountResult,
  outputPath: string,
  sortColumn?: string,
  sortOrder?: 'asc' | 'desc'
): Promise<void> {
  const json = generateDiffJSONReport(before, after, sortColumn, sortOrder);

  // Ensure output directory exists
  const outputDir = path.dirname(outputPath);
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }

  fs.writeFileSync(outputPath, json, 'utf8');

  // Show notification with option to open file
  const openAction = 'Open File';
  const selection = await vscode.window.showInformationMessage(
    `Comparison report exported to: ${outputPath}`,
    openAction
  );

  if (selection === openAction) {
    const uri = vscode.Uri.file(outputPath);
    await vscode.commands.executeCommand('vscode.open', uri);
  }
}

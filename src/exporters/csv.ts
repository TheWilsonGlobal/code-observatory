import * as vscode from 'vscode';
import * as fs from 'fs';
import * as path from 'path';
import { CountResult } from '../types';
import { sortLanguageStats } from '../core/counter';

/**
 * Escape CSV field value
 */
function escapeCSV(value: string): string {
  // Escape quotes by doubling them
  const escaped = value.replace(/"/g, '""');
  // Wrap in quotes if contains comma, quote, or a line break (LF or bare CR)
  if (
    escaped.includes(',') ||
    escaped.includes('"') ||
    escaped.includes('\n') ||
    escaped.includes('\r')
  ) {
    return `"${escaped}"`;
  }
  return escaped;
}

/**
 * Generate CSV report for count results
 */
export function generateCSVReport(
  result: CountResult,
  sortColumn?: string,
  sortOrder?: 'asc' | 'desc'
): string {
  let languages = result.languages;

  // Apply sorting if specified
  if (sortColumn) {
    languages = sortLanguageStats(languages, sortColumn, sortOrder || 'desc');
  }

  // Generate header
  let csv = 'Language,Files,Code,Comment,Blank,Total\n';

  // Generate data rows
  for (const lang of languages) {
    csv += `${escapeCSV(lang.language)},${lang.files},${lang.code},${lang.comment},${lang.blank},${lang.total}\n`;
  }

  return csv;
}

/**
 * Export count result to CSV file
 */
export async function exportToCSV(
  result: CountResult,
  outputPath: string,
  sortColumn?: string,
  sortOrder?: 'asc' | 'desc'
): Promise<void> {
  const csv = generateCSVReport(result, sortColumn, sortOrder);

  // Ensure output directory exists
  const outputDir = path.dirname(outputPath);
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }

  fs.writeFileSync(outputPath, csv, 'utf8');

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
 * Generate CSV report for diff comparison
 */
export function generateDiffCSVReport(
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

  // Create a map of before stats
  const beforeMap = new Map(before.languages.map(l => [l.language, l]));

  // Generate header
  let csv =
    'Language,Files Before,Files After,Files Change,Code Before,Code After,Code Change,Comment Before,Comment After,Comment Change,Blank Before,Blank After,Blank Change,Total Before,Total After,Total Change\n';

  // Generate data rows
  for (const lang of languages) {
    const beforeLang = beforeMap.get(lang.language);

    if (beforeLang) {
      const filesChange = lang.files - beforeLang.files;
      const codeChange = lang.code - beforeLang.code;
      const commentChange = lang.comment - beforeLang.comment;
      const blankChange = lang.blank - beforeLang.blank;
      const totalChange = lang.total - beforeLang.total;

      csv += `${escapeCSV(lang.language)},${beforeLang.files},${lang.files},${filesChange},${beforeLang.code},${lang.code},${codeChange},${beforeLang.comment},${lang.comment},${commentChange},${beforeLang.blank},${lang.blank},${blankChange},${beforeLang.total},${lang.total},${totalChange}\n`;
    } else {
      // New language in after
      csv += `${escapeCSV(lang.language)},0,${lang.files},${lang.files},0,${lang.code},${lang.code},0,${lang.comment},${lang.comment},0,${lang.blank},${lang.blank},0,${lang.total},${lang.total}\n`;
    }
  }

  return csv;
}

/**
 * Export diff comparison to CSV file
 */
export async function exportDiffToCSV(
  before: CountResult,
  after: CountResult,
  outputPath: string,
  sortColumn?: string,
  sortOrder?: 'asc' | 'desc'
): Promise<void> {
  const csv = generateDiffCSVReport(before, after, sortColumn, sortOrder);

  // Ensure output directory exists
  const outputDir = path.dirname(outputPath);
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }

  fs.writeFileSync(outputPath, csv, 'utf8');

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

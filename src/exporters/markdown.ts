import * as vscode from 'vscode';
import * as fs from 'fs';
import * as path from 'path';
import { CountResult } from '../types';
import { sortLanguageStats } from '../core/counter';

/**
 * Escape a value placed inside a markdown table cell.
 * A bare `|` would otherwise open extra cells and corrupt the row.
 */
function escapeTableCell(value: string): string {
  return value.replace(/\|/g, '\\|');
}

/**
 * Render a value inside a backtick code span.
 * A backtick in the value would otherwise terminate the span early, so the
 * fence is widened past the longest run of backticks the value contains and
 * padded with spaces per the CommonMark code-span rules.
 */
function codeSpan(value: string): string {
  const longestRun = (value.match(/`+/g) || []).reduce((max, run) => Math.max(max, run.length), 0);
  const fence = '`'.repeat(longestRun + 1);
  const padding = value.startsWith('`') || value.endsWith('`') ? ' ' : '';
  return `${fence}${padding}${value}${padding}${fence}`;
}

/**
 * Generate markdown report for count results
 */
export function generateMarkdownReport(
  result: CountResult,
  sortColumn?: string,
  sortOrder?: 'asc' | 'desc'
): string {
  let languages = result.languages;

  // Apply sorting if specified
  if (sortColumn) {
    languages = sortLanguageStats(languages, sortColumn, sortOrder || 'desc');
  }

  const timestamp = result.timestamp.toISOString();
  const formattedTime = new Date(timestamp).toLocaleString();
  const _dirName = path.basename(result.path);

  // Format numbers with commas
  const formatNumber = (n: number): string => n.toLocaleString();

  let markdown = `# Code Observatory Report

**Generated:** ${formattedTime}
**Path:** ${codeSpan(result.path)}

## Summary

- **Total Files:** ${formatNumber(result.summary.totalFiles)}
- **Total Lines:** ${formatNumber(result.summary.totalLines)}
- **Code Lines:** ${formatNumber(result.summary.codeLines)}
- **Comment Lines:** ${formatNumber(result.summary.commentLines)}
- **Blank Lines:** ${formatNumber(result.summary.blankLines)}

## By Language

| Language | Files | Code | Comment | Blank | Total |
|----------|-------|------|---------|-------|-------|
`;

  for (const lang of languages) {
    markdown += `| ${escapeTableCell(lang.language)} | ${formatNumber(lang.files)} | ${formatNumber(lang.code)} | ${formatNumber(lang.comment)} | ${formatNumber(lang.blank)} | ${formatNumber(lang.total)} |\n`;
  }

  return markdown;
}

/**
 * Export count result to markdown file
 */
export async function exportToMarkdown(
  result: CountResult,
  outputPath: string,
  sortColumn?: string,
  sortOrder?: 'asc' | 'desc'
): Promise<void> {
  const markdown = generateMarkdownReport(result, sortColumn, sortOrder);

  // Ensure output directory exists
  const outputDir = path.dirname(outputPath);
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }

  fs.writeFileSync(outputPath, markdown, 'utf8');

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
 * Generate markdown report for diff comparison
 */
export function generateDiffMarkdownReport(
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

  const timestamp = new Date().toLocaleString();
  const beforeTime = before.timestamp.toLocaleString();
  const afterTime = after.timestamp.toLocaleString();

  // Format numbers with commas and signs
  const formatNumber = (n: number): string => n.toLocaleString();
  const formatDiff = (n: number): string => {
    if (n > 0) return `+${formatNumber(n)}`;
    if (n < 0) return formatNumber(n);
    return '0';
  };

  let markdown = `# Code Observatory - Comparison Report

**Generated:** ${timestamp}
**Before:** ${beforeTime}
**After:** ${afterTime}

## Summary Changes

| Metric | Before | After | Change |
|--------|--------|-------|--------|
| Total Files | ${formatNumber(before.summary.totalFiles)} | ${formatNumber(after.summary.totalFiles)} | ${formatDiff(after.summary.totalFiles - before.summary.totalFiles)} |
| Total Lines | ${formatNumber(before.summary.totalLines)} | ${formatNumber(after.summary.totalLines)} | ${formatDiff(after.summary.totalLines - before.summary.totalLines)} |
| Code Lines | ${formatNumber(before.summary.codeLines)} | ${formatNumber(after.summary.codeLines)} | ${formatDiff(after.summary.codeLines - before.summary.codeLines)} |
| Comment Lines | ${formatNumber(before.summary.commentLines)} | ${formatNumber(after.summary.commentLines)} | ${formatDiff(after.summary.commentLines - before.summary.commentLines)} |
| Blank Lines | ${formatNumber(before.summary.blankLines)} | ${formatNumber(after.summary.blankLines)} | ${formatDiff(after.summary.blankLines - before.summary.blankLines)} |

## By Language

| Language | Files (Before) | Files (After) | Change | Code (Before) | Code (After) | Change |
|----------|---------------|--------------|--------|-------------|------------|--------|
`;

  // Create a map of before stats
  const beforeMap = new Map(before.languages.map(l => [l.language, l]));

  for (const lang of languages) {
    const beforeLang = beforeMap.get(lang.language);
    const beforeFiles = beforeLang?.files || 0;
    const beforeCode = beforeLang?.code || 0;
    const filesChange = lang.files - beforeFiles;
    const codeChange = lang.code - beforeCode;

    markdown += `| ${escapeTableCell(lang.language)} | ${formatNumber(beforeFiles)} | ${formatNumber(lang.files)} | ${formatDiff(filesChange)} | ${formatNumber(beforeCode)} | ${formatNumber(lang.code)} | ${formatDiff(codeChange)} |\n`;
  }

  return markdown;
}

/**
 * Export diff comparison to markdown file
 */
export async function exportDiffToMarkdown(
  before: CountResult,
  after: CountResult,
  outputPath: string,
  sortColumn?: string,
  sortOrder?: 'asc' | 'desc'
): Promise<void> {
  const markdown = generateDiffMarkdownReport(before, after, sortColumn, sortOrder);

  // Ensure output directory exists
  const outputDir = path.dirname(outputPath);
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }

  fs.writeFileSync(outputPath, markdown, 'utf8');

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

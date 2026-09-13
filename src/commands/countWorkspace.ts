import * as vscode from 'vscode';
import * as path from 'path';
import { ExtensionConfig, CountResult } from '../types';
import { countWorkspace } from '../core/fileScanner';

/**
 * Handle count workspace command
 */
export async function handleCountWorkspace(
  config: ExtensionConfig,
  historyManager: any
): Promise<void> {
  if (!vscode.workspace.workspaceFolders) {
    vscode.window.showErrorMessage('No workspace folder is open. Please open a folder first.');
    return;
  }

  await vscode.window.withProgress(
    {
      location: vscode.ProgressLocation.Notification,
      title: 'Counting workspace...',
      cancellable: true
    },
    async (progress, token) => {
      try {
        const result = await countWorkspace(config, progress, token);

        // Show summary
        const message = `Counted ${result.summary.totalFiles} files (${result.summary.totalLines} lines total)`;
        vscode.window
          .showInformationMessage(message, 'Show Details', 'Export', 'Save Snapshot')
          .then(async selection => {
            if (selection === 'Show Details') {
              // Show dashboard with results
              vscode.commands.executeCommand('codeObservatory.showDashboard', result);
            } else if (selection === 'Export') {
              // Export to default format
              await handleExport(result, config);
            } else if (selection === 'Save Snapshot') {
              // Save as history snapshot
              await historyManager.saveSnapshot(result);
            }
          });

        // Auto-save to history if enabled
        if (config.autoSaveHistory && config.enableHistory) {
          await historyManager.saveSnapshot(result);
        }
      } catch (error) {
        if (error instanceof Error && error.message === 'Operation cancelled') {
          vscode.window.showInformationMessage('Counting cancelled');
        } else {
          vscode.window.showErrorMessage(`Error counting workspace: ${error}`);
        }
      }
    }
  );
}

/**
 * Handle export with format selection
 */
async function handleExport(result: CountResult, config: ExtensionConfig): Promise<void> {
  const formats = ['Markdown', 'JSON', 'CSV'];
  const format = await vscode.window.showQuickPick(formats, {
    placeHolder: 'Select export format'
  });

  if (!format) {
    return;
  }

  const workspaceFolder = vscode.workspace.workspaceFolders?.[0];
  if (!workspaceFolder) {
    return;
  }

  const outputDir = path.join(workspaceFolder.uri.fsPath, config.outputDirectory);
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, -5);
  const extension = format.toLowerCase();
  const outputPath = path.join(outputDir, `report-${timestamp}.${extension}`);

  // Import and call appropriate exporter
  if (format === 'Markdown') {
    const { exportToMarkdown } = await import('../exporters/markdown.js');
    await exportToMarkdown(result, outputPath);
  } else if (format === 'JSON') {
    const { exportToJSON } = await import('../exporters/json.js');
    await exportToJSON(result, outputPath);
  } else if (format === 'CSV') {
    const { exportToCSV } = await import('../exporters/csv.js');
    await exportToCSV(result, outputPath);
  }
}

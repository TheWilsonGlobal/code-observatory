import * as vscode from 'vscode';
import { ExtensionConfig, CountResult } from './types';
import { DashboardWebviewProvider } from './providers/webviewProvider';
import {
  HistoryManager,
  selectSnapshot,
  selectSnapshotsForCompare
} from './storage/historyManager';
import { handleCountWorkspace as _handleCountWorkspace } from './commands/countWorkspace';
import { handleCountDirectory as _handleCountDirectory } from './commands/countDirectory';
import { toggleRealtimeCounter, initializeRealtimeCounter } from './commands/toggleRealtime';
import { exportToMarkdown } from './exporters/markdown';
import { exportToJSON } from './exporters/json';
import { exportToCSV } from './exporters/csv';

// Global state
let historyManager: HistoryManager | null = null;
let dashboardProvider: DashboardWebviewProvider | null = null;
let lastResult: CountResult | null = null;

/**
 * Get extension configuration
 */
function getConfig(): ExtensionConfig {
  const config = vscode.workspace.getConfiguration('codeObservatory');
  return {
    useGitignore: config.get<boolean>('useGitignore', true),
    useFilesExclude: config.get<boolean>('useFilesExclude', true),
    maxFindFiles: config.get<number>('maxFindFiles', 10000),
    include: config.get<string[]>('include', ['**/*']),
    exclude: config.get<string[]>('exclude', [
      '**/node_modules/**',
      '**/dist/**',
      '**/build/**',
      '**/.git/**',
      '**/*.min.js',
      '**/*.min.css',
      '**/*.map'
    ]),
    outputDirectory: config.get<string>('outputDirectory', '.code-observatory'),
    defaultExportFormat: config.get<'markdown' | 'json' | 'csv'>('defaultExportFormat', 'markdown'),
    defaultSortColumn: config.get<string>('defaultSortColumn', 'code') as 'code',
    defaultSortOrder: config.get<string>('defaultSortOrder', 'desc') as 'desc',
    enableHistory: config.get<boolean>('enableHistory', true),
    maxHistorySize: config.get<number>('maxHistorySize', 50),
    autoSaveHistory: config.get<boolean>('autoSaveHistory', false),
    ignoreUnsupportedLanguages: config.get<boolean>('ignoreUnsupportedLanguages', true)
  };
}

/**
 * Initialize history manager
 */
function initializeHistoryManager(context: vscode.ExtensionContext): void {
  const workspaceFolder = vscode.workspace.workspaceFolders?.[0];
  if (workspaceFolder) {
    historyManager = new HistoryManager(context, workspaceFolder.uri.fsPath);
  }
}

/**
 * Activate extension
 */
export function activate(context: vscode.ExtensionContext): void {
  // Initialize history manager
  initializeHistoryManager(context);

  // Initialize dashboard provider
  dashboardProvider = new DashboardWebviewProvider(context);

  // Initialize real-time counter
  const realtimeConfig = vscode.workspace.getConfiguration('codeObservatory.realtimeCounter');
  if (realtimeConfig.get<boolean>('enabled', true)) {
    initializeRealtimeCounter();
  }

  // Register commands
  context.subscriptions.push(
    vscode.commands.registerCommand('codeObservatory.countWorkspace', async () => {
      const config = getConfig();
      if (!historyManager) {
        vscode.window.showErrorMessage('No workspace folder is open');
        return;
      }
      const result = await vscode.window.withProgress(
        {
          location: vscode.ProgressLocation.Notification,
          title: 'Counting workspace...',
          cancellable: true
        },
        async (progress, token) => {
          const { countWorkspace } = await import('./core/fileScanner.js');
          const result = await countWorkspace(config, progress, token);
          lastResult = result;
          return result;
        }
      );

      if (result) {
        vscode.window
          .showInformationMessage(
            `Counted ${result.summary.totalFiles} files (${result.summary.totalLines} lines)`,
            'Show Dashboard',
            'Export',
            'Save Snapshot'
          )
          .then(async selection => {
            if (selection === 'Show Dashboard' && dashboardProvider) {
              dashboardProvider.show(result);
            } else if (selection === 'Export') {
              await showExportOptions(result);
            } else if (selection === 'Save Snapshot' && historyManager) {
              await historyManager.saveSnapshot(result);
            }
          });

        // Auto-save if enabled
        if (config.autoSaveHistory && historyManager) {
          await historyManager.saveSnapshot(result);
        }
      }
    })
  );

  context.subscriptions.push(
    vscode.commands.registerCommand('codeObservatory.countDirectory', async (uri: vscode.Uri) => {
      const config = getConfig();
      const targetUri = uri || vscode.window.activeTextEditor?.document.uri;

      if (!targetUri) {
        vscode.window.showErrorMessage('Please select a directory or file');
        return;
      }

      const targetPath = targetUri.fsPath;
      if (!historyManager) {
        vscode.window.showErrorMessage('No workspace folder is open');
        return;
      }

      const result = await vscode.window.withProgress(
        {
          location: vscode.ProgressLocation.Notification,
          title: 'Counting directory...',
          cancellable: true
        },
        async (progress, token) => {
          const { countDirectory } = await import('./core/fileScanner.js');
          const result = await countDirectory(targetPath, config, progress, token);
          lastResult = result;
          return result;
        }
      );

      if (result) {
        vscode.window
          .showInformationMessage(
            `Counted ${result.summary.totalFiles} files (${result.summary.totalLines} lines)`,
            'Show Dashboard',
            'Export',
            'Save Snapshot'
          )
          .then(async selection => {
            if (selection === 'Show Dashboard' && dashboardProvider) {
              dashboardProvider.show(result);
            } else if (selection === 'Export') {
              await showExportOptions(result);
            } else if (selection === 'Save Snapshot' && historyManager) {
              await historyManager.saveSnapshot(result);
            }
          });

        // Auto-save if enabled
        if (config.autoSaveHistory && historyManager) {
          await historyManager.saveSnapshot(result);
        }
      }
    })
  );

  context.subscriptions.push(
    vscode.commands.registerCommand(
      'codeObservatory.showDashboard',
      async (result?: CountResult) => {
        const resultToShow = result || lastResult;
        if (!resultToShow) {
          vscode.window.showInformationMessage(
            'No count results available. Please run a count operation first.'
          );
          return;
        }
        if (dashboardProvider) {
          dashboardProvider.show(resultToShow);
        }
      }
    )
  );

  context.subscriptions.push(
    vscode.commands.registerCommand('codeObservatory.exportMarkdown', async () => {
      if (!lastResult) {
        vscode.window.showInformationMessage(
          'No count results available. Please run a count operation first.'
        );
        return;
      }
      const config = getConfig();
      const workspaceFolder = vscode.workspace.workspaceFolders?.[0];
      if (workspaceFolder) {
        const outputPath = `${workspaceFolder.uri.fsPath}/${config.outputDirectory}/report.md`;
        await exportToMarkdown(lastResult, outputPath);
      }
    })
  );

  context.subscriptions.push(
    vscode.commands.registerCommand('codeObservatory.exportJSON', async () => {
      if (!lastResult) {
        vscode.window.showInformationMessage(
          'No count results available. Please run a count operation first.'
        );
        return;
      }
      const config = getConfig();
      const workspaceFolder = vscode.workspace.workspaceFolders?.[0];
      if (workspaceFolder) {
        const outputPath = `${workspaceFolder.uri.fsPath}/${config.outputDirectory}/report.json`;
        await exportToJSON(lastResult, outputPath);
      }
    })
  );

  context.subscriptions.push(
    vscode.commands.registerCommand('codeObservatory.exportCSV', async () => {
      if (!lastResult) {
        vscode.window.showInformationMessage(
          'No count results available. Please run a count operation first.'
        );
        return;
      }
      const config = getConfig();
      const workspaceFolder = vscode.workspace.workspaceFolders?.[0];
      if (workspaceFolder) {
        const outputPath = `${workspaceFolder.uri.fsPath}/${config.outputDirectory}/report.csv`;
        await exportToCSV(lastResult, outputPath);
      }
    })
  );

  context.subscriptions.push(
    vscode.commands.registerCommand('codeObservatory.toggleRealtime', () => {
      toggleRealtimeCounter();
    })
  );

  context.subscriptions.push(
    vscode.commands.registerCommand('codeObservatory.saveSnapshot', async () => {
      if (!lastResult) {
        vscode.window.showInformationMessage(
          'No count results available. Please run a count operation first.'
        );
        return;
      }
      if (!historyManager) {
        vscode.window.showErrorMessage('History manager not available');
        return;
      }

      const name = await vscode.window.showInputBox({
        placeHolder: 'Enter a name for this snapshot (optional)',
        prompt: 'Snapshot name'
      });

      await historyManager.saveSnapshot(lastResult, name || undefined);
    })
  );

  context.subscriptions.push(
    vscode.commands.registerCommand('codeObservatory.showHistory', async () => {
      if (!historyManager) {
        vscode.window.showErrorMessage('History manager not available');
        return;
      }

      const snapshot = await selectSnapshot(historyManager, 'Select a snapshot to view...');
      if (snapshot && dashboardProvider) {
        lastResult = snapshot;
        dashboardProvider.show(snapshot);
      }
    })
  );

  context.subscriptions.push(
    vscode.commands.registerCommand('codeObservatory.compareSnapshots', async () => {
      if (!historyManager) {
        vscode.window.showErrorMessage('History manager not available');
        return;
      }

      const comparison = await selectSnapshotsForCompare(historyManager);
      if (!comparison) {
        return;
      }

      const workspaceFolder = vscode.workspace.workspaceFolders?.[0];
      if (workspaceFolder) {
        const config = getConfig();
        const outputPath = `${workspaceFolder.uri.fsPath}/${config.outputDirectory}/comparison.md`;

        const { exportDiffToMarkdown } = await import('./exporters/markdown.js');
        await exportDiffToMarkdown(comparison.before, comparison.after, outputPath);
      }
    })
  );
}

/**
 * Show export options and execute export
 */
async function showExportOptions(result: CountResult): Promise<void> {
  const format = await vscode.window.showQuickPick(['Markdown', 'JSON', 'CSV'], {
    placeHolder: 'Select export format'
  });

  if (!format) {
    return;
  }

  const config = getConfig();
  const workspaceFolder = vscode.workspace.workspaceFolders?.[0];
  if (!workspaceFolder) {
    return;
  }

  const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, -5);
  const extensionMap: Record<string, string> = { Markdown: 'md', JSON: 'json', CSV: 'csv' };
  const outputPath = `${workspaceFolder.uri.fsPath}/${config.outputDirectory}/report-${timestamp}.${extensionMap[format]}`;

  if (format === 'Markdown') {
    await exportToMarkdown(result, outputPath);
  } else if (format === 'JSON') {
    await exportToJSON(result, outputPath);
  } else if (format === 'CSV') {
    await exportToCSV(result, outputPath);
  }
}

/**
 * Deactivate extension
 */
export function deactivate(): void {
  // Cleanup is handled by vscode.Disposable subscriptions
}

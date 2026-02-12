import * as vscode from 'vscode';
import { countCurrentFile, countSelectedText } from '../core/fileScanner';

// Status bar item for real-time counter
let statusBarItem: vscode.StatusBarItem | null = null;
let isEnabled = false;

/**
 * Toggle real-time counter visibility
 */
export function toggleRealtimeCounter(): void {
  if (statusBarItem) {
    if (isEnabled) {
      statusBarItem.hide();
      isEnabled = false;
    } else {
      statusBarItem.show();
      isEnabled = true;
      updateRealtimeCounter();
    }
  }
}

/**
 * Initialize real-time counter
 */
export function initializeRealtimeCounter(): void {
  if (!statusBarItem) {
    statusBarItem = vscode.window.createStatusBarItem(
      vscode.StatusBarAlignment.Right,
      100
    );
    statusBarItem.command = 'codeObservatory.toggleRealtime';
    statusBarItem.tooltip = 'Code Observatory: Real-time counter (Click to toggle)';
  }

  // Register event listeners
  const subscriptions: vscode.Disposable[] = [];

  subscriptions.push(
    vscode.window.onDidChangeActiveTextEditor(() => {
      if (isEnabled) {
        updateRealtimeCounter();
      }
    })
  );

  subscriptions.push(
    vscode.window.onDidChangeTextEditorSelection(() => {
      if (isEnabled) {
        updateRealtimeCounter();
      }
    })
  );

  subscriptions.push(
    vscode.workspace.onDidChangeTextDocument(() => {
      if (isEnabled) {
        updateRealtimeCounter();
      }
    })
  );
}

/**
 * Update real-time counter display
 */
function updateRealtimeCounter(): void {
  if (!statusBarItem || !isEnabled) {
    return;
  }

  const activeEditor = vscode.window.activeTextEditor;

  if (!activeEditor) {
    statusBarItem.text = '$(file-code) CO: No file';
    return;
  }

  const document = activeEditor.document;

  // Check if we have a selection
  if (!activeEditor.selection.isEmpty) {
    const selectionCount = countSelectedText();
    if (selectionCount) {
      statusBarItem.text = `$(file-code) CO: ${selectionCount.code} code / ${selectionCount.comment} comment / ${selectionCount.blank} blank / ${selectionCount.total} total (selection)`;
      return;
    }
  }

  // Otherwise count the entire file
  const fileCount = countCurrentFile();
  if (fileCount) {
    statusBarItem.text = `$(file-code) CO: ${fileCount.code} code / ${fileCount.comment} comment / ${fileCount.blank} blank / ${fileCount.total} total`;
  } else {
    statusBarItem.text = `$(file-code) CO: ${document.languageId}`;
  }
}

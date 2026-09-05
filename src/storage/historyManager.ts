import * as vscode from 'vscode';
import * as fs from 'fs';
import * as path from 'path';
import { Snapshot, CountResult, HistoryEntry } from '../types';

/**
 * History manager for snapshots
 */
export class HistoryManager {
  private historyFilePath: string;
  private snapshots: Map<string, Snapshot> = new Map();
  private maxHistorySize: number;

  constructor(
    private context: vscode.ExtensionContext,
    private workspaceRoot: string
  ) {
    this.historyFilePath = path.join(
      context.globalStorageUri.fsPath,
      'code-observatory-history.json'
    );
    // Clamp to at least 1: a size of 0 would delete the snapshot that was just
    // saved while still reporting success.
    const configuredMaxHistorySize = vscode.workspace
      .getConfiguration('codeObservatory')
      .get<number>('maxHistorySize', 50);
    this.maxHistorySize = Math.max(1, Math.floor(configuredMaxHistorySize) || 1);
    this.load();
  }

  /**
   * Load history from disk
   */
  private load(): void {
    try {
      if (fs.existsSync(this.historyFilePath)) {
        const data = fs.readFileSync(this.historyFilePath, 'utf8');
        const parsed = JSON.parse(data);
        // Valid JSON of the wrong shape must not poison the store: a bad
        // timestamp yields an Invalid Date whose getTime() is NaN, which breaks
        // the getSnapshots() comparator and renders "Invalid Date" in the UI.
        if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
          throw new Error('History file does not contain a snapshot object');
        }
        const entries: [string, Snapshot][] = [];
        for (const [id, raw] of Object.entries(parsed)) {
          if (raw === null || typeof raw !== 'object') {
            continue;
          }
          const snapshot = this.deserializeSnapshot(raw as any);
          if (Number.isNaN(snapshot.timestamp.getTime())) {
            continue;
          }
          entries.push([id, snapshot]);
        }
        this.snapshots = new Map(entries);
      }
    } catch (error) {
      vscode.window.showWarningMessage(`Failed to load history: ${error}`);
      this.snapshots = new Map();
    }
  }

  /**
   * Save history to disk
   */
  private save(): void {
    try {
      const dir = path.dirname(this.historyFilePath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }

      const data = Object.fromEntries(
        Array.from(this.snapshots.entries()).map(([id, snapshot]) => [
          id,
          this.serializeSnapshot(snapshot)
        ])
      );
      fs.writeFileSync(this.historyFilePath, JSON.stringify(data, null, 2), 'utf8');
    } catch (error) {
      vscode.window.showWarningMessage(`Failed to save history: ${error}`);
    }
  }

  /**
   * Serialize snapshot for storage
   */
  private serializeSnapshot(snapshot: Snapshot): any {
    return {
      id: snapshot.id,
      name: snapshot.name,
      timestamp: snapshot.timestamp,
      path: snapshot.path,
      summary: snapshot.summary,
      languages: snapshot.languages
    };
  }

  /**
   * Deserialize snapshot from storage
   */
  private deserializeSnapshot(data: any): Snapshot {
    return {
      id: data.id,
      name: data.name,
      timestamp: new Date(data.timestamp),
      path: data.path,
      summary: data.summary,
      languages: data.languages,
      fileResults: data.fileResults || []
    };
  }

  /**
   * Generate unique ID
   */
  private generateId(): string {
    return `snap_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Save a new snapshot
   */
  async saveSnapshot(result: CountResult, name?: string): Promise<Snapshot> {
    const id = this.generateId();
    const snapshot: Snapshot = {
      id,
      name: name || new Date(result.timestamp).toLocaleString(),
      ...result
    };

    this.snapshots.set(id, snapshot);

    // Enforce max history size
    if (this.snapshots.size > this.maxHistorySize) {
      const entries = Array.from(this.snapshots.entries());
      entries.sort((a, b) => a[1].timestamp.getTime() - b[1].timestamp.getTime());
      const toDelete = entries.slice(0, entries.length - this.maxHistorySize);
      for (const [id] of toDelete) {
        this.snapshots.delete(id);
      }
    }

    this.save();

    vscode.window.showInformationMessage(`Snapshot saved: ${name || snapshot.name}`);
    return snapshot;
  }

  /**
   * Get all snapshots
   */
  getSnapshots(): Snapshot[] {
    return Array.from(this.snapshots.values()).sort(
      (a, b) => b.timestamp.getTime() - a.timestamp.getTime()
    );
  }

  /**
   * Get history entries (lightweight version for list display)
   */
  getHistoryEntries(): HistoryEntry[] {
    return this.getSnapshots().map(snapshot => ({
      id: snapshot.id,
      timestamp: snapshot.timestamp,
      path: snapshot.path,
      name: snapshot.name,
      summary: snapshot.summary
    }));
  }

  /**
   * Get a snapshot by ID
   */
  getSnapshot(id: string): Snapshot | undefined {
    return this.snapshots.get(id);
  }

  /**
   * Delete a snapshot
   */
  async deleteSnapshot(id: string): Promise<boolean> {
    if (this.snapshots.delete(id)) {
      this.save();
      vscode.window.showInformationMessage('Snapshot deleted');
      return true;
    }
    return false;
  }

  /**
   * Compare two snapshots
   */
  compareSnapshots(id1: string, id2: string): { before: Snapshot; after: Snapshot } | null {
    const before = this.snapshots.get(id1);
    const after = this.snapshots.get(id2);

    if (!before || !after) {
      return null;
    }

    return { before, after };
  }

  /**
   * Clear all snapshots
   */
  async clearHistory(): Promise<void> {
    this.snapshots.clear();
    this.save();
    vscode.window.showInformationMessage('History cleared');
  }
}

/**
 * Quick pick for selecting a snapshot
 */
export async function selectSnapshot(
  historyManager: HistoryManager,
  placeHolder: string
): Promise<Snapshot | null> {
  const entries = historyManager.getHistoryEntries();

  if (entries.length === 0) {
    vscode.window.showInformationMessage('No snapshots available. Run a count operation first.');
    return null;
  }

  const items = entries.map(entry => ({
    label: entry.name || entry.timestamp.toLocaleString(),
    description: `${entry.summary.totalFiles} files, ${entry.summary.totalLines} lines`,
    detail: entry.path,
    snapshotId: entry.id
  }));

  const selected = await vscode.window.showQuickPick(items, {
    placeHolder,
    matchOnDescription: true,
    matchOnDetail: true
  });

  if (!selected) {
    return null;
  }

  return historyManager.getSnapshot(selected.snapshotId) || null;
}

/**
 * Quick pick for comparing two snapshots
 */
export async function selectSnapshotsForCompare(
  historyManager: HistoryManager
): Promise<{ before: Snapshot; after: Snapshot } | null> {
  const entries = historyManager.getHistoryEntries();

  if (entries.length < 2) {
    vscode.window.showInformationMessage('Need at least 2 snapshots to compare.');
    return null;
  }

  // Select "before" snapshot
  const before = await selectSnapshot(historyManager, 'Select "before" snapshot...');
  if (!before) {
    return null;
  }

  // Filter out the "before" snapshot for "after" selection
  const remainingItems = entries
    .filter(e => e.id !== before.id)
    .map(entry => ({
      label: entry.name || entry.timestamp.toLocaleString(),
      description: `${entry.summary.totalFiles} files, ${entry.summary.totalLines} lines`,
      detail: entry.path,
      snapshotId: entry.id
    }));

  const afterItem = await vscode.window.showQuickPick(remainingItems, {
    placeHolder: 'Select "after" snapshot...',
    matchOnDescription: true,
    matchOnDetail: true
  });

  if (!afterItem) {
    return null;
  }

  const after = historyManager.getSnapshot(afterItem.snapshotId);
  if (!after) {
    return null;
  }

  return { before, after };
}

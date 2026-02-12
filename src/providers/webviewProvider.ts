import * as vscode from 'vscode';
import { CountResult, SortOptions, FilterOptions } from '../types';

/**
 * Webview provider for Code Observatory dashboard
 */
export class DashboardWebviewProvider {
  private panel: vscode.WebviewPanel | null = null;
  private currentResult: CountResult | null = null;

  constructor(private context: vscode.ExtensionContext) {}

  /**
   * Show or focus the dashboard
   */
  async show(result?: CountResult): Promise<void> {
    if (result) {
      this.currentResult = result;
    }

    if (this.panel) {
      this.panel.reveal(this.panel.viewColumn);
      this.updateWebview();
      return;
    }

    this.panel = vscode.window.createWebviewPanel(
      'codeObservatoryDashboard',
      'Code Observatory Dashboard',
      vscode.ViewColumn.One,
      {
        enableScripts: true,
        retainContextWhenHidden: true,
        localResourceRoots: [
          vscode.Uri.joinPath(this.context.extensionUri, 'webview')
        ]
      }
    );

    this.panel.webview.onDidReceiveMessage(
      async (message) => {
        switch (message.command) {
          case 'export':
            await this.handleExport(message.format);
            break;
          case 'sort':
            this.handleSort(message.column, message.order);
            break;
          case 'filter':
            this.handleFilter(message.options);
            break;
          case 'requestData':
            this.sendData();
            break;
        }
      },
      undefined,
      this.context.subscriptions
    );

    this.panel.onDidDispose(
      () => {
        this.panel = null;
      },
      null,
      this.context.subscriptions
    );

    this.updateWebview();
  }

  /**
   * Update the webview content
   */
  private updateWebview(): void {
    if (!this.panel) {
      return;
    }

    this.panel.webview.html = this.getHtmlContent();
  }

  /**
   * Generate HTML content for the webview
   */
  private getHtmlContent(): string {
    const result = this.currentResult;
    if (!result) {
      return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Code Observatory Dashboard</title>
  <style>
    body { font-family: var(--vscode-font-family); padding: 20px; color: var(--vscode-foreground); background: var(--vscode-editor-background); }
    h1 { color: var(--vscode-foreground); }
    p { color: var(--vscode-foreground); }
  </style>
</head>
<body>
  <h1>Code Observatory Dashboard</h1>
  <p>No data available. Please run a count operation first.</p>
</body>
</html>`;
    }

    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Code Observatory Dashboard</title>
  <style>
    * { box-sizing: border-box; }
    body {
      font-family: var(--vscode-font-family);
      padding: 0;
      margin: 0;
      color: var(--vscode-foreground);
      background: var(--vscode-editor-background);
    }
    .container {
      padding: 20px;
      max-width: 1200px;
      margin: 0 auto;
    }
    .header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 20px;
      padding-bottom: 15px;
      border-bottom: 1px solid var(--vscode-panel-border);
    }
    .header h1 {
      margin: 0;
      font-size: 24px;
      color: var(--vscode-foreground);
    }
    .timestamp {
      font-size: 12px;
      color: var(--vscode-descriptionForeground);
    }
    .summary {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
      gap: 15px;
      margin-bottom: 25px;
    }
    .summary-card {
      background: var(--vscode-editor-background);
      border: 1px solid var(--vscode-panel-border);
      border-radius: 6px;
      padding: 15px;
      text-align: center;
    }
    .summary-card .label {
      font-size: 12px;
      color: var(--vscode-descriptionForeground);
      margin-bottom: 8px;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }
    .summary-card .value {
      font-size: 28px;
      font-weight: bold;
      color: var(--vscode-foreground);
    }
    .controls {
      display: flex;
      gap: 10px;
      margin-bottom: 20px;
      flex-wrap: wrap;
      align-items: center;
    }
    .controls input, .controls select {
      background: var(--vscode-input-background);
      border: 1px solid var(--vscode-input-border);
      color: var(--vscode-input-foreground);
      padding: 6px 10px;
      border-radius: 4px;
      font-family: inherit;
      font-size: 13px;
    }
    .controls input:focus, .controls select:focus {
      outline: 1px solid var(--vscode-focusBorder);
      outline-offset: -1px;
    }
    .controls input[type="text"] {
      flex: 1;
      min-width: 150px;
    }
    .controls button {
      background: var(--vscode-button-background);
      border: none;
      color: var(--vscode-button-foreground);
      padding: 6px 14px;
      border-radius: 4px;
      cursor: pointer;
      font-family: inherit;
      font-size: 13px;
      display: flex;
      align-items: center;
      gap: 6px;
    }
    .controls button:hover {
      background: var(--vscode-button-hoverBackground);
    }
    .table-container {
      overflow-x: auto;
      border: 1px solid var(--vscode-panel-border);
      border-radius: 6px;
      background: var(--vscode-editor-background);
    }
    table {
      width: 100%;
      border-collapse: collapse;
      font-size: 13px;
    }
    th {
      background: var(--vscode-editor-inactiveSelectionBackground);
      position: sticky;
      top: 0;
      z-index: 10;
      text-align: left;
      padding: 10px 12px;
      font-weight: 500;
      color: var(--vscode-foreground);
      border-bottom: 1px solid var(--vscode-panel-border);
      cursor: pointer;
      user-select: none;
    }
    th:hover {
      background: var(--vscode-editor-selectionBackground);
    }
    th .sort-indicator {
      margin-left: 5px;
      font-size: 10px;
      opacity: 0.7;
    }
    td {
      padding: 8px 12px;
      border-bottom: 1px solid var(--vscode-widget-border);
      color: var(--vscode-foreground);
    }
    tr:hover {
      background: var(--vscode-editor-inactiveSelectionBackground);
    }
    .language-name {
      font-weight: 500;
    }
    .number {
      text-align: right;
      font-variant-numeric: tabular-nums;
    }
    .empty-state {
      text-align: center;
      padding: 40px;
      color: var(--vscode-descriptionForeground);
    }
    .chart-container {
      margin-top: 20px;
      padding: 15px;
      background: var(--vscode-editor-background);
      border: 1px solid var(--vscode-panel-border);
      border-radius: 6px;
    }
    .chart-container h3 {
      margin-top: 0;
      font-size: 14px;
      color: var(--vscode-foreground);
    }
    .bar-chart {
      display: flex;
      flex-direction: column;
      gap: 8px;
      margin-top: 15px;
    }
    .bar-row {
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .bar-label {
      min-width: 100px;
      font-size: 12px;
      color: var(--vscode-foreground);
    }
    .bar-wrapper {
      flex: 1;
      height: 24px;
      background: var(--vscode-editor-inactiveSelectionBackground);
      border-radius: 3px;
      overflow: hidden;
      position: relative;
    }
    .bar-fill {
      height: 100%;
      background: var(--vscode-button-background);
      transition: width 0.3s ease;
    }
    .bar-value {
      position: absolute;
      right: 10px;
      top: 50%;
      transform: translateY(-50%);
      font-size: 11px;
      color: var(--vscode-foreground);
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <div>
        <h1>Code Observatory Dashboard</h1>
        <div class="timestamp">Generated: ${new Date(result.timestamp).toLocaleString()}</div>
      </div>
      <div>
        <button onclick="exportData('markdown')">Export MD</button>
        <button onclick="exportData('json')">Export JSON</button>
        <button onclick="exportData('csv')">Export CSV</button>
      </div>
    </div>

    <div class="summary">
      <div class="summary-card">
        <div class="label">Total Files</div>
        <div class="value">${this.formatNumber(result.summary.totalFiles)}</div>
      </div>
      <div class="summary-card">
        <div class="label">Code Lines</div>
        <div class="value">${this.formatNumber(result.summary.codeLines)}</div>
      </div>
      <div class="summary-card">
        <div class="label">Comment Lines</div>
        <div class="value">${this.formatNumber(result.summary.commentLines)}</div>
      </div>
      <div class="summary-card">
        <div class="label">Blank Lines</div>
        <div class="value">${this.formatNumber(result.summary.blankLines)}</div>
      </div>
      <div class="summary-card">
        <div class="label">Total Lines</div>
        <div class="value">${this.formatNumber(result.summary.totalLines)}</div>
      </div>
    </div>

    <div class="controls">
      <input type="text" id="filterInput" placeholder="Filter by language name..." oninput="applyFilter()">
      <select id="sortColumn" onchange="applySort()">
        <option value="language">Sort by Language</option>
        <option value="files" selected>Sort by Files</option>
        <option value="code">Sort by Code</option>
        <option value="comment">Sort by Comment</option>
        <option value="blank">Sort by Blank</option>
        <option value="total">Sort by Total</option>
      </select>
      <select id="sortOrder" onchange="applySort()">
        <option value="desc">Descending</option>
        <option value="asc">Ascending</option>
      </select>
      <button onclick="clearFilters()">Clear Filters</button>
    </div>

    <div class="table-container">
      <table id="languagesTable">
        <thead>
          <tr>
            <th onclick="sortBy('language')">
              Language <span class="sort-indicator" id="sort-language"></span>
            </th>
            <th onclick="sortBy('files')">
              Files <span class="sort-indicator" id="sort-files">▼</span>
            </th>
            <th onclick="sortBy('code')">
              Code <span class="sort-indicator" id="sort-code"></span>
            </th>
            <th onclick="sortBy('comment')">
              Comment <span class="sort-indicator" id="sort-comment"></span>
            </th>
            <th onclick="sortBy('blank')">
              Blank <span class="sort-indicator" id="sort-blank"></span>
            </th>
            <th onclick="sortBy('total')">
              Total <span class="sort-indicator" id="sort-total"></span>
            </th>
          </tr>
        </thead>
        <tbody id="tableBody">
        </tbody>
      </table>
    </div>

    <div class="chart-container">
      <h3>Language Distribution (by Code Lines)</h3>
      <div class="bar-chart" id="barChart"></div>
    </div>
  </div>

  <script>
    const vscode = acquireVsCodeApi();
    let currentData = ${JSON.stringify(result)};
    let currentSortColumn = 'files';
    let currentSortOrder = 'desc';
    let currentFilter = '';

    function formatNumber(n) {
      return n.toLocaleString();
    }

    function applyFilter() {
      currentFilter = document.getElementById('filterInput').value.toLowerCase();
      renderTable();
      renderChart();
    }

    function applySort() {
      currentSortColumn = document.getElementById('sortColumn').value;
      currentSortOrder = document.getElementById('sortOrder').value;
      renderTable();
      renderChart();
    }

    function sortBy(column) {
      if (currentSortColumn === column) {
        currentSortOrder = currentSortOrder === 'desc' ? 'asc' : 'desc';
      } else {
        currentSortColumn = column;
        currentSortOrder = 'desc';
      }
      document.getElementById('sortColumn').value = currentSortColumn;
      document.getElementById('sortOrder').value = currentSortOrder;
      renderTable();
      renderChart();
    }

    function clearFilters() {
      currentFilter = '';
      document.getElementById('filterInput').value = '';
      renderTable();
      renderChart();
    }

    function getFilteredAndSortedData() {
      let data = [...currentData.languages];

      // Apply filter
      if (currentFilter) {
        data = data.filter(lang => lang.language.toLowerCase().includes(currentFilter));
      }

      // Apply sort
      data.sort((a, b) => {
        let comparison = 0;
        switch (currentSortColumn) {
          case 'language':
            comparison = a.language.localeCompare(b.language);
            break;
          case 'files':
            comparison = a.files - b.files;
            break;
          case 'code':
            comparison = a.code - b.code;
            break;
          case 'comment':
            comparison = a.comment - b.comment;
            break;
          case 'blank':
            comparison = a.blank - b.blank;
            break;
          case 'total':
            comparison = a.total - b.total;
            break;
        }
        return currentSortOrder === 'asc' ? comparison : -comparison;
      });

      return data;
    }

    function renderTable() {
      const data = getFilteredAndSortedData();
      const tbody = document.getElementById('tableBody');

      if (data.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" class="empty-state">No languages match your filter</td></tr>';
        return;
      }

      tbody.innerHTML = data.map(lang => \`
        <tr>
          <td class="language-name">\${lang.language}</td>
          <td class="number">\${formatNumber(lang.files)}</td>
          <td class="number">\${formatNumber(lang.code)}</td>
          <td class="number">\${formatNumber(lang.comment)}</td>
          <td class="number">\${formatNumber(lang.blank)}</td>
          <td class="number">\${formatNumber(lang.total)}</td>
        </tr>
      \`).join('');
    }

    function renderChart() {
      const data = getFilteredAndSortedData().slice(0, 10); // Top 10
      const container = document.getElementById('barChart');
      const maxCode = Math.max(...data.map(l => l.code));

      container.innerHTML = data.map(lang => {
        const percentage = (lang.code / maxCode * 100).toFixed(1);
        return \`
          <div class="bar-row">
            <div class="bar-label">\${lang.language}</div>
            <div class="bar-wrapper">
              <div class="bar-fill" style="width: \${percentage}%"></div>
              <div class="bar-value">\${formatNumber(lang.code)}</div>
            </div>
          </div>
        \`;
      }).join('');
    }

    function exportData(format) {
      vscode.postMessage({
        command: 'export',
        format: format
      });
    }

    // Initial render
    renderTable();
    renderChart();
  </script>
</body>
</html>`;
  }

  /**
   * Format number with commas
   */
  private formatNumber(n: number): string {
    return n.toLocaleString();
  }

  /**
   * Handle export request
   */
  private async handleExport(format: string): Promise<void> {
    if (!this.currentResult) {
      return;
    }

    const result = this.currentResult;
    const workspaceFolder = vscode.workspace.workspaceFolders?.[0];
    if (!workspaceFolder) {
      return;
    }

    const config = vscode.workspace.getConfiguration('codeObservatory');
    const outputDirectory = config.get<string>('outputDirectory', '.code-observatory');
    const outputPath = vscode.Uri.joinPath(workspaceFolder.uri, outputDirectory, `report.${format}`);

    // Import and call appropriate exporter
    if (format === 'markdown') {
      const { exportToMarkdown } = await import('../exporters/markdown');
      await exportToMarkdown(result, outputPath.fsPath);
    } else if (format === 'json') {
      const { exportToJSON } = await import('../exporters/json');
      await exportToJSON(result, outputPath.fsPath);
    } else if (format === 'csv') {
      const { exportToCSV } = await import('../exporters/csv');
      await exportToCSV(result, outputPath.fsPath);
    }
  }

  /**
   * Handle sort request
   */
  private handleSort(column: string, order: string): void {
    // Sort is handled in JavaScript, just update the display
    this.updateWebview();
  }

  /**
   * Handle filter request
   */
  private handleFilter(options: FilterOptions): void {
    // Filter is handled in JavaScript, just update the display
    this.updateWebview();
  }

  /**
   * Send data to webview
   */
  private sendData(): void {
    if (!this.panel || !this.currentResult) {
      return;
    }

    this.panel.webview.postMessage({
      command: 'updateData',
      data: this.currentResult
    });
  }

  /**
   * Update the result data
   */
  updateResult(result: CountResult): void {
    this.currentResult = result;
    this.updateWebview();
  }
}

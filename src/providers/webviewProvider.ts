import * as vscode from 'vscode';
import { CountResult, FilterOptions } from '../types';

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
        localResourceRoots: [vscode.Uri.joinPath(this.context.extensionUri, 'webview')]
      }
    );

    this.panel.webview.onDidReceiveMessage(
      async message => {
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
          case 'openFile':
            await this.handleOpenFile(message.path);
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
      width: 100%;
      max-width: 100%;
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
    .tabs {
      color: var(--vscode-textLink-foreground);
      text-decoration: var(--vscode-textLink-activeForeground);
      cursor: pointer;
      transition: color 0.2s ease;
    }
    .file-link:hover {
      color: var(--vscode-textLink-activeForeground);
      text-decoration: underline;
    }
    .files-table-container {
      margin-top: 20px;
      max-height: 600px;
      overflow-y: auto;
    }
    .files-table-container table {
      font-size: 12px;
    }
    .files-table-container td {
      padding: 6px 10px;
    }
    .files-table-container .path-cell {
      max-width: 400px;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .files-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 10px;
    }
    .files-header h3 {
      margin: 0;
      font-size: 14px;
      color: var(--vscode-foreground);
    }
    .files-count {
      font-size: 12px;
      color: var(--vscode-descriptionForeground);
    }
    .pagination {
      display: flex;
      gap: 5px;
      align-items: center;
      margin-top: 10px;
      font-size: 12px;
    }
    .pagination button {
      background: var(--vscode-button-secondaryBackground);
      border: none;
      color: var(--vscode-button-secondaryForeground);
      padding: 4px 8px;
      border-radius: 3px;
      cursor: pointer;
      font-size: 11px;
    }
    .pagination button:hover {
      background: var(--vscode-button-secondaryHoverBackground);
    }
    .pagination button:disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }
    .page-info {
      color: var(--vscode-descriptionForeground);
    }
    .tabs {
      display: flex;
      border-bottom: 1px solid var(--vscode-panel-border);
      margin-bottom: 20px;
    }
    .tab {
      padding: 10px 20px;
      cursor: pointer;
      border-bottom: 2px solid transparent;
      color: var(--vscode-foreground);
      font-size: 14px;
      transition: all 0.2s ease;
    }
    .tab:hover {
      background: var(--vscode-editor-inactiveSelectionBackground);
    }
    .tab.active {
      border-bottom-color: var(--vscode-textLink-foreground);
      color: var(--vscode-textLink-foreground);
      font-weight: 500;
    }
    .tab-content {
      display: none;
    }
    .tab-content.active {
      display: block;
    }
    .top-files-section {
      margin-top: 30px;
    }
    .top-files-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 15px;
    }
    .top-files-header h3 {
      margin: 0;
      font-size: 16px;
      color: var(--vscode-foreground);
    }
    .top-files-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 13px;
    }
    .top-files-table th {
      background: var(--vscode-editor-inactiveSelectionBackground);
      text-align: left;
      padding: 10px 12px;
      font-weight: 500;
      color: var(--vscode-foreground);
      border-bottom: 1px solid var(--vscode-panel-border);
    }
    .top-files-table td {
      padding: 8px 12px;
      border-bottom: 1px solid var(--vscode-widget-border);
      color: var(--vscode-foreground);
    }
    .top-files-table tr:hover {
      background: var(--vscode-editor-inactiveSelectionBackground);
    }
    .top-files-table .file-path-cell {
      max-width: 500px;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .top-files-table .file-link {
      color: var(--vscode-textLink-foreground);
      cursor: pointer;
      transition: color 0.2s ease;
    }
    .top-files-table .file-link:hover {
      color: var(--vscode-textLink-activeForeground);
      text-decoration: underline;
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

    <div class="tabs">
      <div class="tab active" onclick="switchTab('summary')" id="tab-summary">Summary</div>
      <div class="tab" onclick="switchTab('files')" id="tab-files">Files</div>
      <div class="tab" onclick="switchTab('languages')" id="tab-languages">Types</div>
    </div>

    <!-- Summary Tab -->
    <div class="tab-content active" id="content-summary">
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

      <!-- Top 5 Files Section -->
      <div class="top-files-section">
        <div class="top-files-header">
          <h3>Top 5 Files by Code Lines</h3>
        </div>
        <div class="table-container">
          <table class="top-files-table">
            <thead>
              <tr>
                <th>File</th>
                <th>Code</th>
                <th>Comment</th>
                <th>Blank</th>
                <th>Total</th>
              </tr>
            </thead>
            <tbody id="topFilesTableBody"></tbody>
          </table>
        </div>
      </div>
    </div>

    <!-- Files Tab -->
    <div class="tab-content" id="content-files">
      <div class="files-header">
        <h3>Files</h3>
        <span class="files-count" id="filesCount"></span>
      </div>
      <div class="controls" style="margin-bottom: 10px;">
        <input type="text" id="fileFilterInput" placeholder="Filter by file name..." oninput="applyFileFilter()">
        <select id="fileSortColumn" onchange="applyFileSort()">
          <option value="path">Sort by Path</option>
          <option value="code" selected>Sort by Code</option>
          <option value="comment">Sort by Comment</option>
          <option value="blank">Sort by Blank</option>
          <option value="total">Sort by Total</option>
        </select>
        <select id="fileSortOrder" onchange="applyFileSort()">
          <option value="desc">Descending</option>
          <option value="asc">Ascending</option>
        </select>
      </div>
      <div class="files-table-container">
        <table id="filesTable">
          <thead>
            <tr>
              <th onclick="sortFilesBy('path')">Path <span class="sort-indicator" id="filesort-path"></span></th>
              <th onclick="sortFilesBy('code')">Code <span class="sort-indicator" id="filesort-code">▼</span></th>
              <th onclick="sortFilesBy('comment')">Comment <span class="sort-indicator" id="filesort-comment"></span></th>
              <th onclick="sortFilesBy('blank')">Blank <span class="sort-indicator" id="filesort-blank"></span></th>
              <th onclick="sortFilesBy('total')">Total <span class="sort-indicator" id="filesort-total"></span></th>
            </tr>
          </thead>
          <tbody id="filesTableBody"></tbody>
        </table>
      </div>
      <div class="pagination">
        <button onclick="firstFilesPage()" id="firstPageBtn">&laquo; First</button>
        <button onclick="prevFilesPage()" id="prevPageBtn">&lsaquo; Prev</button>
        <span class="page-info" id="pageInfo">Page 1 of 1</span>
        <button onclick="nextFilesPage()" id="nextPageBtn">Next &rsaquo;</button>
        <button onclick="lastFilesPage()" id="lastPageBtn">Last &raquo;</button>
      </div>
    </div>

    <!-- Language Tab -->
    <div class="tab-content" id="content-languages">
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

    function switchTab(tabName) {
      // Remove active class from all tabs and contents
      document.querySelectorAll('.tab').forEach(tab => tab.classList.remove('active'));
      document.querySelectorAll('.tab-content').forEach(content => content.classList.remove('active'));

      // Add active class to selected tab and content
      document.getElementById('tab-' + tabName).classList.add('active');
      document.getElementById('content-' + tabName).classList.add('active');
    }

    function applyFilter() {
      currentFilter = document.getElementById('filterInput').value.toLowerCase();
      renderTable();
    }

    function applySort() {
      currentSortColumn = document.getElementById('sortColumn').value;
      currentSortOrder = document.getElementById('sortOrder').value;
      renderTable();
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
    }

    function clearFilters() {
      currentFilter = '';
      document.getElementById('filterInput').value = '';
      renderTable();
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

    function exportData(format) {
      vscode.postMessage({
        command: 'export',
        format: format
      });
    }

    // Files table state
    let filesCurrentPage = 1;
    let filesPageSize = 50;
    let filesCurrentSortColumn = 'code';
    let filesCurrentSortOrder = 'desc';
    let filesCurrentFilter = '';

    function getFilteredAndSortedFiles() {
      let files = [...(currentData.fileResults || [])];

      // Apply filter
      if (filesCurrentFilter) {
        files = files.filter(f => f.path.toLowerCase().includes(filesCurrentFilter));
      }

      // Apply sort
      files.sort((a, b) => {
        let comparison = 0;
        switch (filesCurrentSortColumn) {
          case 'path':
            comparison = a.path.localeCompare(b.path);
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
        return filesCurrentSortOrder === 'asc' ? comparison : -comparison;
      });

      return files;
    }

    function applyFileFilter() {
      filesCurrentFilter = document.getElementById('fileFilterInput').value.toLowerCase();
      filesCurrentPage = 1;
      renderFilesTable();
    }

    function applyFileSort() {
      filesCurrentSortColumn = document.getElementById('fileSortColumn').value;
      filesCurrentSortOrder = document.getElementById('fileSortOrder').value;
      renderFilesTable();
    }

    function sortFilesBy(column) {
      if (filesCurrentSortColumn === column) {
        filesCurrentSortOrder = filesCurrentSortOrder === 'desc' ? 'asc' : 'desc';
      } else {
        filesCurrentSortColumn = column;
        filesCurrentSortOrder = 'desc';
      }
      document.getElementById('fileSortColumn').value = filesCurrentSortColumn;
      document.getElementById('fileSortOrder').value = filesCurrentSortOrder;
      renderFilesTable();
    }

    function updateFileSortIndicators() {
      const columns = ['path', 'code', 'comment', 'blank', 'total'];
      columns.forEach(col => {
        const indicator = document.getElementById('filesort-' + col);
        if (indicator) {
          indicator.textContent = filesCurrentSortColumn === col
            ? (filesCurrentSortOrder === 'desc' ? '▼' : '▲')
            : '';
        }
      });
    }

    function renderFilesTable() {
      const files = getFilteredAndSortedFiles();
      const tbody = document.getElementById('filesTableBody');
      const totalPages = Math.ceil(files.length / filesPageSize);
      filesCurrentPage = Math.max(1, Math.min(filesCurrentPage, totalPages || 1));

      const startIdx = (filesCurrentPage - 1) * filesPageSize;
      const endIdx = startIdx + filesPageSize;
      const pageFiles = files.slice(startIdx, endIdx);

      // Update count
      document.getElementById('filesCount').textContent = \`Showing \${startIdx + 1}-\${Math.min(endIdx, files.length)} of \${files.length} files\`;

      if (files.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" class="empty-state">No files match your filter</td></tr>';
      } else {
        tbody.innerHTML = pageFiles.map(f => {
          const escapedPathForAttr = f.path.replace(/"/g, '&quot;');
          return \`
            <tr>
              <td class="path-cell">
                <span class="file-link" title="Click to open: \${f.path}" data-file-path="\${escapedPathForAttr}">\${f.path}</span>
              </td>
              <td class="number">\${formatNumber(f.code)}</td>
              <td class="number">\${formatNumber(f.comment)}</td>
              <td class="number">\${formatNumber(f.blank)}</td>
              <td class="number">\${formatNumber(f.total)}</td>
            </tr>
          \`;
        }).join('');
      }

      // Update pagination
      document.getElementById('pageInfo').textContent = \`Page \${filesCurrentPage} of \${totalPages || 1}\`;
      document.getElementById('firstPageBtn').disabled = filesCurrentPage === 1;
      document.getElementById('prevPageBtn').disabled = filesCurrentPage === 1;
      document.getElementById('nextPageBtn').disabled = filesCurrentPage >= totalPages;
      document.getElementById('lastPageBtn').disabled = filesCurrentPage >= totalPages;

      updateFileSortIndicators();
    }

    function firstFilesPage() {
      filesCurrentPage = 1;
      renderFilesTable();
    }

    function prevFilesPage() {
      if (filesCurrentPage > 1) {
        filesCurrentPage--;
        renderFilesTable();
      }
    }

    function nextFilesPage() {
      const files = getFilteredAndSortedFiles();
      const totalPages = Math.ceil(files.length / filesPageSize);
      if (filesCurrentPage < totalPages) {
        filesCurrentPage++;
        renderFilesTable();
      }
    }

    function lastFilesPage() {
      const files = getFilteredAndSortedFiles();
      filesCurrentPage = Math.ceil(files.length / filesPageSize);
      renderFilesTable();
    }

    // Render top 5 files in summary tab
    function renderTopFiles() {
      const files = [...(currentData.fileResults || [])];
      // Sort by code lines descending
      files.sort((a, b) => b.code - a.code);
      // Get top 5
      const topFiles = files.slice(0, 5);
      const tbody = document.getElementById('topFilesTableBody');

      if (topFiles.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" class="empty-state">No files available</td></tr>';
        return;
      }

      tbody.innerHTML = topFiles.map((f, index) => {
        const escapedPathForAttr = f.path.replace(/"/g, '&quot;');
        const displayPath = f.path.length > 80 ? f.path.substring(0, 80) + '...' : f.path;
        return \`
          <tr>
            <td class="file-path-cell">
              <span class="file-link" title="\${index + 1}. \${f.path}" data-file-path="\${escapedPathForAttr}">\${index + 1}. \${displayPath}</span>
            </td>
            <td class="number">\${formatNumber(f.code)}</td>
            <td class="number">\${formatNumber(f.comment)}</td>
            <td class="number">\${formatNumber(f.blank)}</td>
            <td class="number">\${formatNumber(f.total)}</td>
          </tr>
        \`;
      }).join('');
    }

    // Event delegation for file link clicks
    document.addEventListener('click', function(event) {
      const target = event.target;
      if (target.classList.contains('file-link')) {
        const filePath = target.getAttribute('data-file-path');
        if (filePath) {
          vscode.postMessage({
            command: 'openFile',
            path: filePath
          });
        }
      }
    });

    // Initial render
    renderTable();
    renderFilesTable();
    renderTopFiles();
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
    const outputPath = vscode.Uri.joinPath(
      workspaceFolder.uri,
      outputDirectory,
      `report.${format}`
    );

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
  private handleSort(_column: string, _order: string): void {
    // Sort is handled in JavaScript, just update the display
    this.updateWebview();
  }

  /**
   * Handle filter request
   */
  private handleFilter(_options: FilterOptions): void {
    // Filter is handled in JavaScript, just update the display
    this.updateWebview();
  }

  /**
   * Handle open file request
   */
  private async handleOpenFile(filePath: string): Promise<void> {
    try {
      const workspaceFolder = vscode.workspace.workspaceFolders?.[0];
      if (!workspaceFolder) {
        vscode.window.showErrorMessage('No workspace folder found');
        return;
      }

      // Convert relative path to absolute if needed
      const absolutePath = filePath.startsWith(workspaceFolder.uri.fsPath)
        ? filePath
        : vscode.Uri.joinPath(workspaceFolder.uri, filePath).fsPath;

      const uri = vscode.Uri.file(absolutePath);
      await vscode.commands.executeCommand('vscode.open', uri);
    } catch (error) {
      vscode.window.showErrorMessage(`Failed to open file: ${error}`);
    }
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

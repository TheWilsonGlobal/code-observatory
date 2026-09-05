# Code Observatory

A VS Code extension for analyzing and visualizing code statistics. Based on vscode-counter with enhanced flexibility including sorting, filtering, and multiple export formats.

[![Version](https://img.shields.io/visual-studio-marketplace/v/code-observatory.code-observatory)](https://marketplace.visualstudio.com/items?itemName=code-observatory.code-observatory)
[![Installs](https://img.shields.io/visual-studio-marketplace/i/code-observatory.code-observatory)](https://marketplace.visualstudio.com/items?itemName=code-observatory.code-observatory)
[![Rating](https://img.shields.io/visual-studio-marketplace/r/code-observatory.code-observatory)](https://marketplace.visualstudio.com/items?itemName=code-observatory.code-observatory)
[![License](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

## Table of Contents

- [Features](#features)
- [Installation](#installation)
- [Usage](#usage)
- [Configuration](#configuration)
- [Dashboard Features](#dashboard-features)
- [Commands](#commands)
- [Contributing](#contributing)
- [License](#license)
- [Disclaimer](#disclaimer)
- [Code of Conduct](#code-of-conduct)

## Installation

### From Marketplace

1. Open VS Code
2. Go to Extensions (Ctrl+Shift+X)
3. Search for "Code Observatory"
4. Click Install

### From VSIX File

```bash
# Install from .vsix file
code --install-extension code-observatory-0.x.x.vsix
```

## Features

- **Count lines of code** in workspace or directory
  - Code lines, comment lines, and blank lines
  - Support for multiple programming languages via VS Code language extensions
- **Interactive dashboard** with sorting and filtering
- **Multiple export formats** - Markdown, JSON, CSV
- **Real-time counter** for current file
- **History tracking** - Save and compare snapshots over time
- **Smart exclusions** - Uses `.gitignore` and VS Code's `files.exclude` settings

## Usage

### Count in Workspace

1. Open the command palette (`Ctrl+Shift+P` or `Cmd+Shift+P`)
2. Select `Code Observatory: Count lines in workspace`
3. View results in the interactive dashboard

### Count in Directory

1. Right-click on a folder in the Explorer
2. Select `Count lines in directory`
3. View results in the interactive dashboard

### Real-time Counter

1. Open the command palette
2. Select `Code Observatory: Toggle Real-time Counter`
3. See live statistics in the status bar

### Export Results

After counting, choose from:
- **Export as Markdown** - Formatted table report
- **Export as JSON** - Machine-readable data
- **Export as CSV** - Spreadsheet-compatible format

### History & Comparison

- **Save Snapshot** - Save current statistics for later comparison
- **Show History** - View and load previous snapshots
- **Compare Snapshots** - Generate comparison reports

## Configuration

```json
{
  // Use .gitignore files for excluding files
  "codeObservatory.useGitignore": true,

  // Use VS Code's files.exclude setting
  "codeObservatory.useFilesExclude": true,

  // Maximum number of files to search
  "codeObservatory.maxFindFiles": 10000,

  // Include glob patterns
  "codeObservatory.include": ["**/*"],

  // Exclude glob patterns
  "codeObservatory.exclude": [
    "**/node_modules/**",
    "**/dist/**",
    "**/build/**",
    "**/.git/**",
    "**/*.min.js",
    "**/*.min.css"
  ],

  // Default export format
  "codeObservatory.defaultExportFormat": "markdown",

  // Default sort column (language, files, code, comment, blank, total)
  "codeObservatory.defaultSortColumn": "code",

  // Default sort order (asc, desc)
  "codeObservatory.defaultSortOrder": "desc",

  // Enable history tracking
  "codeObservatory.enableHistory": true,

  // Maximum history entries
  "codeObservatory.maxHistorySize": 50,

  // Auto-save history after counting
  "codeObservatory.autoSaveHistory": false,

  // Ignore unsupported languages
  "codeObservatory.ignoreUnsupportedLanguages": true
}
```

## Dashboard Features

The interactive dashboard provides:
- **Summary cards** - Quick overview of total statistics
- **Sortable table** - Click any column header to sort
- **Filter** - Type to filter by language name
- **Visual chart** - Bar chart showing language distribution
- **Export buttons** - Quick export to your preferred format

## Commands

| Command | Description |
|---------|-------------|
| `Code Observatory: Summarize this workspace` | Count all code in workspace |
| `Code Observatory: Summarize this directory` | Count code in selected folder |
| `Code Observatory: Show Dashboard` | Open interactive webview |
| `Code Observatory: Export as Markdown` | Export results as .md file |
| `Code Observatory: Export as JSON` | Export results as .json file |
| `Code Observatory: Export as CSV` | Export results as .csv file |
| `Code Observatory: Toggle Real-time Counter` | Show/hide real-time status bar |
| `Code Observatory: Save Snapshot` | Save current statistics |
| `Code Observatory: Show History` | View historical snapshots |

## Contributing

We welcome contributions! Please see [CONTRIBUTING.md](CONTRIBUTING.md) for guidelines on:
- Reporting bugs
- Suggesting enhancements
- Submitting pull requests
- Coding standards

## Development Setup

```bash
# Clone the repository
git clone https://github.com/your-username/code-observatory.git
cd code-observatory

# Install dependencies
pnpm install

# Run in development
# Press F5 in VS Code or run:
pnpm run watch
```

## Code Quality

This project uses:
- **ESLint** - `pnpm run lint` / `pnpm run lint:fix`
- **Prettier** - `pnpm run format` / `pnpm run format:check`
- **TypeScript** - Strict mode enabled

## License

This project is licensed under the [MIT License](LICENSE).

## Disclaimer

Please read our [DISCLAIMER.md](DISCLAIMER.md) for information about:
- Software warranty
- Data privacy
- Limitation of liability

## Code of Conduct

Please read and follow our [Code of Conduct](CODE_OF_CONDUCT.md) in all interactions with this project.

## Acknowledgments

Based on [vscode-counter](https://github.com/uctakeoff/vscode-counter) by uctakeoff.

Built with:
- [VS Code Extension API](https://code.visualstudio.com/api)
- [TypeScript](https://www.typescriptlang.org/)
- [Chart.js](https://www.chartjs.org/)

/**
 * Code statistics for a specific language
 */
export interface LanguageStats {
  /** Language name */
  language: string;
  /** Number of files */
  files: number;
  /** Number of code lines */
  code: number;
  /** Number of comment lines */
  comment: number;
  /** Number of blank lines */
  blank: number;
  /** Total lines */
  total: number;
}

/**
 * Summary statistics for a count operation
 */
export interface SummaryStats {
  /** Total number of files counted */
  totalFiles: number;
  /** Total number of lines */
  totalLines: number;
  /** Total code lines */
  codeLines: number;
  /** Total comment lines */
  commentLines: number;
  /** Total blank lines */
  blankLines: number;
}

/**
 * Complete count result
 */
export interface CountResult {
  /** Timestamp when the count was performed */
  timestamp: Date;
  /** Workspace or directory path */
  path: string;
  /** Summary statistics */
  summary: SummaryStats;
  /** Statistics per language */
  languages: LanguageStats[];
  /** Per-file results */
  fileResults: FileCountResult[];
}

/**
 * Snapshot for history tracking
 */
export interface Snapshot extends CountResult {
  /** Unique snapshot ID */
  id: string;
  /** Optional snapshot name/label */
  name?: string;
}

/**
 * Export format options
 */
export type ExportFormat = 'markdown' | 'json' | 'csv';

/**
 * Sort column options
 */
export type SortColumn = 'language' | 'files' | 'code' | 'comment' | 'blank' | 'total';

/**
 * Sort order options
 */
export type SortOrder = 'asc' | 'desc';

/**
 * Filter options for the dashboard
 */
export interface FilterOptions {
  /** Text filter for language name */
  languageFilter?: string;
  /** Minimum files count */
  minFiles?: number;
  /** Maximum files count */
  maxFiles?: number;
  /** Minimum code lines */
  minCodeLines?: number;
}

/**
 * Sort options
 */
export interface SortOptions {
  /** Column to sort by */
  column: SortColumn;
  /** Sort order */
  order: SortOrder;
}

/**
 * Configuration for the extension
 */
export interface ExtensionConfig {
  useGitignore: boolean;
  useFilesExclude: boolean;
  maxFindFiles: number;
  include: string[];
  exclude: string[];
  outputDirectory: string;
  defaultExportFormat: ExportFormat;
  defaultSortColumn: SortColumn;
  defaultSortOrder: SortOrder;
  enableHistory: boolean;
  maxHistorySize: number;
  autoSaveHistory: boolean;
  ignoreUnsupportedLanguages: boolean;
}

/**
 * File count result for a single file
 */
export interface FileCountResult {
  /** File path */
  path: string;
  /** Language ID */
  languageId: string;
  /** Code lines */
  code: number;
  /** Comment lines */
  comment: number;
  /** Blank lines */
  blank: number;
  /** Total lines */
  total: number;
}

/**
 * History entry metadata
 */
export interface HistoryEntry {
  /** Entry ID */
  id: string;
  /** Timestamp */
  timestamp: Date;
  /** Path that was counted */
  path: string;
  /** Optional name/label */
  name?: string;
  /** Summary for quick display */
  summary: SummaryStats;
}

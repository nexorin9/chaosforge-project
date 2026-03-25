/**
 * 报告生成器类型定义
 */

export interface ReportConfig {
  title?: string;
  description?: string;
  author?: string;
  generatedAt?: Date;
  includeMetadata?: boolean;
  includeSummary?: boolean;
  includeCharts?: boolean;
  locale?: string;
}

export interface ReportSection {
  type: 'header' | 'summary' | 'table' | 'chart' | 'list' | 'text' | 'divider';
  title?: string;
  data?: unknown;
  options?: Record<string, unknown>;
}

export interface ReportOptions {
  format: 'text' | 'json' | 'csv' | 'html' | 'markdown';
  template?: string;
  config?: ReportConfig;
  sections?: ReportSection[];
}

export interface ReportResult {
  success: boolean;
  content?: string;
  metadata?: {
    format: string;
    generatedAt: Date;
    recordCount?: number;
    fields?: string[];
  };
  errors?: string[];
}

export interface TableReportOptions {
  headers?: string[];
  columns?: string[];
  maxRows?: number;
  showRowNumbers?: boolean;
  alignment?: 'left' | 'center' | 'right';
}

export interface CsvReportOptions {
  delimiter?: string;
  includeHeader?: boolean;
  columns?: string[];
}

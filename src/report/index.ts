/**
 * 报告生成器模块导出
 */

export {
  ReportGenerator,
  createReportGenerator,
  generateReport,
  generateAnalysisReport
} from './generator.js';

export {
  TextFormatter,
  JsonFormatter,
  CsvFormatter,
  HtmlFormatter,
  MarkdownFormatter
} from './formatters/index.js';

export type {
  ReportConfig,
  ReportSection,
  ReportOptions,
  ReportResult,
  TableReportOptions,
  CsvReportOptions
} from './types.js';

export type {
  JsonReportOptions,
  HtmlReportOptions,
  MarkdownReportOptions
} from './formatters/index.js';

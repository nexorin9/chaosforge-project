/**
 * 报告生成器
 */

import {
  TextFormatter,
  JsonFormatter,
  CsvFormatter,
  HtmlFormatter,
  MarkdownFormatter,
  type JsonReportOptions,
  type HtmlReportOptions,
  type MarkdownReportOptions
} from './formatters/index.js';
import type {
  ReportResult,
  ReportConfig,
  TableReportOptions,
  CsvReportOptions
} from './types.js';

export interface GeneratorOptions {
  format?: 'text' | 'json' | 'csv' | 'html' | 'markdown';
  config?: ReportConfig;
  tableOptions?: TableReportOptions;
  csvOptions?: CsvReportOptions;
  jsonOptions?: JsonReportOptions;
  htmlOptions?: HtmlReportOptions;
  markdownOptions?: MarkdownReportOptions;
}

/**
 * 创建报告生成器
 */
export function createReportGenerator(data: Record<string, unknown>[], options?: GeneratorOptions) {
  return new ReportGenerator(data, options);
}

/**
 * 报告生成器类
 */
export class ReportGenerator {
  private data: Record<string, unknown>[];
  private options: GeneratorOptions;

  constructor(data: Record<string, unknown>[], options?: GeneratorOptions) {
    this.data = data;
    this.options = {
      format: options?.format || 'text',
      config: options?.config,
      tableOptions: options?.tableOptions,
      csvOptions: options?.csvOptions,
      jsonOptions: options?.jsonOptions,
      htmlOptions: options?.htmlOptions,
      markdownOptions: options?.markdownOptions
    };
  }

  /**
   * 生成报告
   */
  public generate(format?: 'text' | 'json' | 'csv' | 'html' | 'markdown'): ReportResult {
    const outputFormat = format || this.options.format || 'text';

    try {
      let content: string;
      let metadata: ReportResult['metadata'];

      switch (outputFormat) {
        case 'text':
          content = this.generateText();
          break;

        case 'json':
          content = this.generateJson();
          break;

        case 'csv':
          content = this.generateCsv();
          break;

        case 'html':
          content = this.generateHtml();
          break;

        case 'markdown':
          content = this.generateMarkdown();
          break;

        default:
          return {
            success: false,
            errors: [`不支持的格式: ${outputFormat}`]
          };
      }

      metadata = {
        format: outputFormat,
        generatedAt: new Date(),
        recordCount: this.data.length,
        fields: this.data.length > 0 ? Object.keys(this.data[0]) : []
      };

      return {
        success: true,
        content,
        metadata
      };
    } catch (error) {
      return {
        success: false,
        errors: [(error as Error).message]
      };
    }
  }

  /**
   * 生成文本格式报告
   */
  private generateText(): string {
    const config = this.options.config || {};
    const lines: string[] = [];

    // Header
    if (config.title) {
      lines.push(config.title);
      lines.push('='.repeat(config.title.length));
      lines.push('');
    }

    if (config.description) {
      lines.push(config.description);
      lines.push('');
    }

    // Metadata
    if (config.includeMetadata) {
      const meta: Record<string, unknown> = {
        '生成时间': config.generatedAt?.toLocaleString('zh-CN') || new Date().toLocaleString('zh-CN'),
        '记录数': this.data.length,
        '字段数': this.data.length > 0 ? Object.keys(this.data[0]).length : 0
      };

      const textFormatter = new TextFormatter([]);
      lines.push(textFormatter.formatKeyValue(meta));
      lines.push('');
    }

    // Summary
    if (config.includeSummary) {
      const summary = this.generateSummary();
      lines.push(summary);
      lines.push('');
    }

    // Table
    const tableFormatter = new TextFormatter(this.data, this.options.tableOptions);
    lines.push(tableFormatter.format());

    return lines.join('\n');
  }

  /**
   * 生成 JSON 格式报告
   */
  private generateJson(): string {
    const jsonOptions = this.options.jsonOptions || {};
    const formatter = new JsonFormatter(this.data, jsonOptions);

    if (jsonOptions.includeMetadata) {
      const metadata = {
        generatedAt: new Date().toISOString(),
        recordCount: this.data.length,
        fields: this.data.length > 0 ? Object.keys(this.data[0]) : []
      };
      return formatter.formatWithMetadata(metadata);
    }

    return formatter.format();
  }

  /**
   * 生成 CSV 格式报告
   */
  private generateCsv(): string {
    const csvOptions = this.options.csvOptions || {};
    const formatter = new CsvFormatter(this.data, csvOptions);
    return formatter.format();
  }

  /**
   * 生成 HTML 格式报告
   */
  private generateHtml(): string {
    const htmlOptions: HtmlReportOptions = {
      ...this.options.htmlOptions,
      title: this.options.config?.title || '数据报告',
      tableOptions: this.options.tableOptions
    };
    const formatter = new HtmlFormatter(this.data, htmlOptions);
    return formatter.format();
  }

  /**
   * 生成 Markdown 格式报告
   */
  private generateMarkdown(): string {
    const markdownOptions: MarkdownReportOptions = {
      title: this.options.config?.title,
      includeHeader: true,
      includeFooter: true,
      tableOptions: this.options.tableOptions
    };
    const formatter = new MarkdownFormatter(this.data, markdownOptions);
    return formatter.format();
  }

  /**
   * 生成摘要信息
   */
  private generateSummary(): string {
    if (this.data.length === 0) return '无数据';

    const summary: Record<string, unknown> = {
      '总记录数': this.data.length
    };

    // 数值字段统计
    const numericFields = this.getNumericFields();
    for (const field of numericFields.slice(0, 10)) { // 最多统计10个字段
      const values = this.data.map(r => Number(r[field])).filter(v => !isNaN(v));
      if (values.length > 0) {
        summary[`${field} - 平均`] = (values.reduce((a, b) => a + b, 0) / values.length).toFixed(2);
        summary[`${field} - 最小`] = Math.min(...values);
        summary[`${field} - 最大`] = Math.max(...values);
      }
    }

    const textFormatter = new TextFormatter([]);
    return textFormatter.formatKeyValue(summary, '数据摘要');
  }

  /**
   * 获取数值字段
   */
  private getNumericFields(): string[] {
    if (this.data.length === 0) return [];

    const fields = Object.keys(this.data[0]);
    return fields.filter(field => {
      const values = this.data.slice(0, 100).map(r => Number(r[field]));
      const validCount = values.filter(v => !isNaN(v)).length;
      return validCount > values.length * 0.8; // 80%以上为数值
    });
  }

  /**
   * 生成错误报告
   */
  public generateErrorReport(errors: string[]): ReportResult {
    try {
      const format = this.options.format || 'html';
      let content: string;

      if (format === 'html') {
        const formatter = new HtmlFormatter([]);
        content = formatter.formatErrorReport(errors);
      } else if (format === 'markdown') {
        const formatter = new MarkdownFormatter([]);
        content = formatter.formatSection('错误报告', errors.map(e => `- ${e}`).join('\n'), 1);
      } else if (format === 'json') {
        content = JSON.stringify({
          success: false,
          errors,
          generatedAt: new Date().toISOString()
        }, null, 2);
      } else {
        content = `错误报告\n${'='.repeat(20)}\n${errors.map(e => `- ${e}`).join('\n')}`;
      }

      return {
        success: false,
        content,
        metadata: {
          format,
          generatedAt: new Date()
        },
        errors
      };
    } catch (error) {
      return {
        success: false,
        errors: [(error as Error).message]
      };
    }
  }

  /**
   * 生成多格式报告
   */
  public generateMultiFormat(): Record<string, string> {
    const formats: Array<'text' | 'json' | 'csv' | 'html' | 'markdown'> = ['text', 'json', 'csv', 'html', 'markdown'];
    const results: Record<string, string> = {};

    for (const format of formats) {
      const result = this.generate(format);
      if (result.success && result.content) {
        results[format] = result.content;
      }
    }

    return results;
  }
}

/**
 * 快速生成报告（便捷函数）
 */
export function generateReport(
  data: Record<string, unknown>[],
  format: 'text' | 'json' | 'csv' | 'html' | 'markdown' = 'text',
  options?: GeneratorOptions
): string {
  const generator = new ReportGenerator(data, { ...options, format });
  const result = generator.generate(format);
  if (!result.success || !result.content) {
    throw new Error(result.errors?.join(', ') || '报告生成失败');
  }
  return result.content;
}

/**
 * 生成分析结果报告
 */
export function generateAnalysisReport(
  analysisResult: {
    success: boolean;
    data?: unknown;
    errors?: string[];
    warnings?: string[];
    summary?: Record<string, unknown>;
  },
  format: 'text' | 'json' | 'csv' | 'html' | 'markdown' = 'text',
  config?: ReportConfig
): ReportResult {
  if (!analysisResult.success) {
    const generator = new ReportGenerator([], { format, config });
    return generator.generateErrorReport(analysisResult.errors || ['未知错误']);
  }

  const data = Array.isArray(analysisResult.data)
    ? analysisResult.data as Record<string, unknown>[]
    : [];

  const generator = new ReportGenerator(data, { format, config });

  if (analysisResult.warnings && analysisResult.warnings.length > 0) {
    // Include warnings in metadata if possible
  }

  return generator.generate(format);
}

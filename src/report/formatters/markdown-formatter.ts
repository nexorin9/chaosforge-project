/**
 * Markdown 格式报告生成器
 */

import type { TableReportOptions } from '../types.js';

export interface MarkdownReportOptions {
  title?: string;
  includeHeader?: boolean;
  includeFooter?: boolean;
  tableOptions?: TableReportOptions;
}

export class MarkdownFormatter {
  private data: Record<string, unknown>[];
  private options: MarkdownReportOptions;

  constructor(data: Record<string, unknown>[], options: MarkdownReportOptions = {}) {
    this.data = data;
    this.options = {
      title: options.title,
      includeHeader: options.includeHeader ?? true,
      includeFooter: options.includeFooter ?? true,
      tableOptions: options.tableOptions
    };
  }

  private formatValue(value: unknown): string {
    if (value === null || value === undefined) return '-';
    if (typeof value === 'object') return JSON.stringify(value);
    return String(value).replace(/\|/g, '\\|').replace(/\n/g, ' ');
  }

  public format(): string {
    const lines: string[] = [];

    // Title
    if (this.options.title) {
      lines.push(`# ${this.options.title}`);
      lines.push('');
    }

    // Summary
    if (this.options.includeFooter) {
      const maxRows = this.options.tableOptions?.maxRows || this.data.length;
      lines.push(`**记录数:** ${this.data.length}`);
      if (this.data.length > maxRows) {
        lines.push(`(显示前 ${maxRows} 条)`);
      }
      lines.push('');
    }

    // Table
    const headers = this.options.tableOptions?.headers ||
      (this.data.length > 0 ? Object.keys(this.data[0]) : []);
    const columns = this.options.tableOptions?.columns || headers;
    const maxRows = this.options.tableOptions?.maxRows || this.data.length;
    const rowsToShow = this.data.slice(0, maxRows);

    // Header row
    let headerLine = '';
    if (this.options.tableOptions?.showRowNumbers) {
      headerLine = '| # ';
    }
    headerLine += '| ' + headers.map(h => this.formatValue(h)).join(' | ') + ' |';
    lines.push(headerLine);

    // Separator row
    let separatorLine = '';
    if (this.options.tableOptions?.showRowNumbers) {
      separatorLine = '|---';
    }
    separatorLine += '| ' + headers.map(() => '---').join(' | ') + ' |';
    lines.push(separatorLine);

    // Data rows
    for (let i = 0; i < rowsToShow.length; i++) {
      const row = rowsToShow[i];
      let rowLine = '';
      if (this.options.tableOptions?.showRowNumbers) {
        rowLine = `| ${i + 1} `;
      }
      rowLine += '| ' + columns.map(col => this.formatValue(row[col])).join(' | ') + ' |';
      lines.push(rowLine);
    }

    lines.push('');

    // Footer
    if (this.options.includeFooter) {
      lines.push('---');
      lines.push(`*生成时间: ${new Date().toLocaleString('zh-CN')}*`);
    }

    return lines.join('\n');
  }

  public formatSection(title: string, content: string, level: number = 2): string {
    const prefix = '#'.repeat(Math.min(level, 6));
    return `${prefix} ${title}\n\n${content}\n`;
  }

  public formatList(items: string[], ordered: boolean = false): string {
    if (ordered) {
      return items.map((item, idx) => `${idx + 1}. ${item}`).join('\n');
    }
    return items.map(item => `- ${item}`).join('\n');
  }

  public formatKeyValue(data: Record<string, unknown>): string {
    return Object.entries(data)
      .map(([key, value]) => `**${key}:** ${this.formatValue(value)}`)
      .join('\n\n');
  }
}

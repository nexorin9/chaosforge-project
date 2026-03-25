/**
 * CSV 格式报告生成器
 */

import type { CsvReportOptions } from '../types.js';

export class CsvFormatter {
  private data: Record<string, unknown>[];
  private options: CsvReportOptions;

  constructor(data: Record<string, unknown>[], options: CsvReportOptions = {}) {
    this.data = data;
    this.options = {
      delimiter: options.delimiter || ',',
      includeHeader: options.includeHeader ?? true,
      columns: options.columns
    };
  }

  private escapeValue(value: unknown): string {
    if (value === null || value === undefined) return '';
    const str = String(value);
    // Escape quotes and wrap in quotes if contains delimiter, quote, or newline
    if (str.includes(this.options.delimiter!) ||
        str.includes('"') ||
        str.includes('\n') ||
        str.includes('\r')) {
      return '"' + str.replace(/"/g, '""') + '"';
    }
    return str;
  }

  public format(): string {
    if (this.data.length === 0) return '';

    const lines: string[] = [];
    const columns = this.options.columns || Object.keys(this.data[0]);

    // Header
    if (this.options.includeHeader) {
      lines.push(columns.map(c => this.escapeValue(c)).join(this.options.delimiter));
    }

    // Data rows
    for (const row of this.data) {
      const values = columns.map(col => this.escapeValue(row[col]));
      lines.push(values.join(this.options.delimiter));
    }

    return lines.join('\n');
  }

  public formatWithTotals(totals: Record<string, unknown>): string {
    const csv = this.format();
    if (Object.keys(totals).length === 0) return csv;

    const columns = this.options.columns || Object.keys(this.data[0]);
    const totalLine = columns.map(col => {
      const value = totals[col];
      return this.escapeValue(value);
    }).join(this.options.delimiter);

    return csv + '\n' + totalLine;
  }
}

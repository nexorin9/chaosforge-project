/**
 * 文本格式报告生成器
 */

import type { TableReportOptions } from '../types.js';

export class TextFormatter {
  private columnWidths: number[] = [];
  private headers: string[] = [];
  private data: Record<string, unknown>[] = [];
  private options: TableReportOptions;

  constructor(data: Record<string, unknown>[], options: TableReportOptions = {}) {
    this.data = data;
    this.options = {
      headers: options.headers,
      columns: options.columns,
      maxRows: options.maxRows || 100,
      showRowNumbers: options.showRowNumbers ?? true,
      alignment: options.alignment || 'left'
    };
    this.calculateHeaders();
  }

  private calculateHeaders(): void {
    if (this.options.headers && this.options.headers.length > 0) {
      this.headers = this.options.headers;
    } else if (this.data.length > 0) {
      const firstRow = this.data[0];
      this.headers = this.options.columns || Object.keys(firstRow);
    }

    // Calculate column widths
    this.columnWidths = this.headers.map((header, idx) => {
      let maxWidth = this.truncateWidth(header);
      for (const row of this.data.slice(0, this.options.maxRows || 100)) {
        const key = this.options.columns?.[idx] || this.headers[idx];
        const value = row[key];
        const valueStr = this.formatValue(value);
        maxWidth = Math.max(maxWidth, this.truncateWidth(valueStr));
      }
      return Math.min(maxWidth + 2, 50); // Cap at 50 chars
    });
  }

  private truncateWidth(str: string): number {
    // Count display width (中文=2, ASCII=1)
    let width = 0;
    for (const char of str) {
      width += char.charCodeAt(0) > 127 ? 2 : 1;
      if (width > 50) break;
    }
    return width;
  }

  private formatValue(value: unknown): string {
    if (value === null || value === undefined) return '';
    if (typeof value === 'object') return JSON.stringify(value);
    return String(value);
  }

  private padRight(str: string, width: number): string {
    let result = str;
    let currentWidth = this.truncateWidth(str);
    while (currentWidth < width) {
      result += ' ';
      currentWidth++;
    }
    return result;
  }

  private padLeft(str: string, width: number): string {
    let result = str;
    let currentWidth = this.truncateWidth(str);
    while (currentWidth < width) {
      result = ' ' + result;
      currentWidth++;
    }
    return result;
  }

  private createSeparator(): string {
    return '+' + this.columnWidths.map(w => '-'.repeat(w)).join('+') + '+';
  }

  private createRow(values: string[], rowNum?: number): string {
    const cells: string[] = [];

    if (this.options.showRowNumbers && rowNum !== undefined) {
      const numStr = String(rowNum);
      cells.push(this.options.alignment === 'right'
        ? this.padLeft(numStr, 4)
        : this.padRight(numStr, 4));
    }

    for (let i = 0; i < values.length; i++) {
      const value = values[i];
      const width = this.columnWidths[i + (this.options.showRowNumbers ? 1 : 0)] || 10;
      cells.push(
        this.options.alignment === 'right'
          ? this.padLeft(value, width)
          : this.padRight(value, width)
      );
    }

    return '|' + cells.map(c => ' ' + c + ' ').join('|') + '|';
  }

  public format(): string {
    const lines: string[] = [];

    // Header
    lines.push(this.createSeparator());
    lines.push(this.createRow(this.headers));
    lines.push(this.createSeparator());

    // Data rows
    const maxRows = this.options.maxRows || 100;
    const rowsToShow = this.data.slice(0, maxRows);

    for (let i = 0; i < rowsToShow.length; i++) {
      const row = rowsToShow[i];
      const values = this.headers.map((_, idx) => {
        const key = this.options.columns?.[idx] || this.headers[idx];
        const value = row[key];
        return this.formatValue(value);
      });
      lines.push(this.createRow(values, this.options.showRowNumbers ? i + 1 : undefined));
    }

    // Footer
    lines.push(this.createSeparator());

    // Row count
    if (this.data.length > maxRows) {
      lines.push(`(${this.data.length} 条记录，仅显示前 ${maxRows} 条)`);
    } else {
      lines.push(`(共 ${this.data.length} 条记录)`);
    }

    return lines.join('\n');
  }

  public formatAsList(items: string[], title?: string): string {
    const lines: string[] = [];

    if (title) {
      lines.push(title);
      lines.push('='.repeat(title.length));
    }

    for (const item of items) {
      lines.push(`• ${item}`);
    }

    lines.push('');
    lines.push(`(共 ${items.length} 项)`);

    return lines.join('\n');
  }

  public formatKeyValue(data: Record<string, unknown>, title?: string): string {
    const lines: string[] = [];
    const maxKeyWidth = Math.max(...Object.keys(data).map(k => this.truncateWidth(k)));

    if (title) {
      lines.push(title);
      lines.push('='.repeat(title.length));
    }

    for (const [key, value] of Object.entries(data)) {
      const valueStr = this.formatValue(value);
      const padding = ' '.repeat(maxKeyWidth - this.truncateWidth(key) + 2);
      lines.push(`${key}${padding}: ${valueStr}`);
    }

    return lines.join('\n');
  }
}

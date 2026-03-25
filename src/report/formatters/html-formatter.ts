/**
 * HTML 格式报告生成器
 */

import type { TableReportOptions } from '../types.js';

export interface HtmlReportOptions {
  title?: string;
  css?: string;
  includeHeader?: boolean;
  includeFooter?: boolean;
  tableOptions?: TableReportOptions;
}

export class HtmlFormatter {
  private data: Record<string, unknown>[];
  private options: HtmlReportOptions;

  constructor(data: Record<string, unknown>[], options: HtmlReportOptions = {}) {
    this.data = data;
    this.options = {
      title: options.title || '报告',
      css: options.css || this.getDefaultCss(),
      includeHeader: options.includeHeader ?? true,
      includeFooter: options.includeFooter ?? true,
      tableOptions: options.tableOptions
    };
  }

  private getDefaultCss(): string {
    return `
      body {
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
        line-height: 1.6;
        color: #333;
        max-width: 1200px;
        margin: 0 auto;
        padding: 20px;
      }
      h1 { color: #2c3e50; border-bottom: 2px solid #3498db; padding-bottom: 10px; }
      h2 { color: #34495e; margin-top: 30px; }
      table {
        width: 100%;
        border-collapse: collapse;
        margin: 20px 0;
        background: white;
      }
      th {
        background: #3498db;
        color: white;
        padding: 12px;
        text-align: left;
        font-weight: 600;
      }
      td { padding: 10px 12px; border-bottom: 1px solid #ddd; }
      tr:hover { background: #f5f5f5; }
      tr:nth-child(even) { background: #f9f9f9; }
      .summary {
        background: #ecf0f1;
        padding: 15px;
        border-radius: 5px;
        margin: 20px 0;
      }
      .error { color: #e74c3c; }
      .warning { color: #f39c12; }
      .footer {
        margin-top: 30px;
        padding-top: 20px;
        border-top: 1px solid #ddd;
        color: #7f8c8d;
        font-size: 0.9em;
      }
      .badge {
        display: inline-block;
        padding: 2px 8px;
        border-radius: 3px;
        font-size: 0.85em;
      }
      .badge-success { background: #2ecc71; color: white; }
      .badge-error { background: #e74c3c; color: white; }
    `;
  }

  private formatValue(value: unknown): string {
    if (value === null || value === undefined) return '<span style="color:#999">-</span>';
    if (typeof value === 'boolean') {
      return value ? '<span class="badge badge-success">是</span>' : '<span class="badge badge-error">否</span>';
    }
    if (typeof value === 'object') return JSON.stringify(value);
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  public format(): string {
    const headers = this.options.tableOptions?.headers ||
      (this.data.length > 0 ? Object.keys(this.data[0]) : []);
    const columns = this.options.tableOptions?.columns || headers;

    const rows = this.data.slice(0, this.options.tableOptions?.maxRows || 1000).map((row, idx) => {
      const cells = columns.map(col => `<td>${this.formatValue(row[col])}</td>`);
      if (this.options.tableOptions?.showRowNumbers) {
        cells.unshift(`<td style="color:#999;text-align:center">${idx + 1}</td>`);
      }
      return `<tr>${cells.join('')}</tr>`;
    }).join('\n');

    let html = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${this.escapeHtml(this.options.title || '报告')}</title>
  <style>${this.options.css}</style>
</head>
<body>
  <h1>${this.escapeHtml(this.options.title || '数据报告')}</h1>
`;

    // Summary section
    if (this.options.includeFooter) {
      html += `
  <div class="summary">
    <strong>记录数:</strong> ${this.data.length}
    ${this.data.length > (this.options.tableOptions?.maxRows || 1000)
        ? ` (显示前 ${this.options.tableOptions?.maxRows || 1000} 条)`
        : ''}
  </div>
`;
    }

    // Table
    const headerCells = headers.map((h, idx) => {
      const col = this.options.tableOptions?.columns?.[idx] || h;
      return `<th>${this.escapeHtml(col)}</th>`;
    });
    if (this.options.tableOptions?.showRowNumbers) {
      headerCells.unshift('<th style="width:50px;text-align:center">#</th>');
    }

    html += `
  <table>
    ${this.options.includeHeader ? `<thead><tr>${headerCells.join('')}</tr></thead>` : ''}
    <tbody>
      ${rows}
    </tbody>
  </table>
`;

    // Footer
    if (this.options.includeFooter) {
      html += `
  <div class="footer">
    <p>生成时间: ${new Date().toLocaleString('zh-CN')}</p>
  </div>
`;
    }

    html += `
</body>
</html>`;

    return html;
  }

  private escapeHtml(str: string): string {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  public formatErrorReport(errors: string[]): string {
    return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <title>错误报告</title>
  <style>${this.options.css}</style>
</head>
<body>
  <h1 class="error">错误报告</h1>
  <div class="summary">
    <p>发现 ${errors.length} 个错误:</p>
    <ul>
      ${errors.map(e => `<li class="error">${this.escapeHtml(e)}</li>`).join('\n')}
    </ul>
  </div>
</body>
</html>`;
  }
}

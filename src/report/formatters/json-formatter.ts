/**
 * JSON 格式报告生成器
 */

export interface JsonReportOptions {
  pretty?: boolean;
  indent?: number;
  includeMetadata?: boolean;
  includeSummary?: boolean;
}

export class JsonFormatter {
  private data: unknown;
  private options: JsonReportOptions;

  constructor(data: unknown, options: JsonReportOptions = {}) {
    this.data = data;
    this.options = {
      pretty: options.pretty ?? true,
      indent: options.indent ?? 2,
      includeMetadata: options.includeMetadata ?? true,
      includeSummary: options.includeSummary ?? true
    };
  }

  public format(): string {
    if (this.options.pretty) {
      return JSON.stringify(this.data, null, this.options.indent);
    }
    return JSON.stringify(this.data);
  }

  public formatWithMetadata(metadata: Record<string, unknown>): string {
    const output: Record<string, unknown> = {};

    if (this.options.includeMetadata) {
      output._metadata = metadata;
    }

    if (this.options.includeSummary) {
      output.data = this.data;
    }

    if (this.options.pretty) {
      return JSON.stringify(output, null, this.options.indent);
    }
    return JSON.stringify(output);
  }

  public formatAnalysisResult(result: {
    success: boolean;
    data?: unknown;
    errors?: string[];
    warnings?: string[];
    summary?: Record<string, unknown>;
  }): string {
    const output: Record<string, unknown> = {
      success: result.success,
      generatedAt: new Date().toISOString()
    };

    if (result.data !== undefined) {
      output.data = result.data;
    }

    if (result.errors && result.errors.length > 0) {
      output.errors = result.errors;
    }

    if (result.warnings && result.warnings.length > 0) {
      output.warnings = result.warnings;
    }

    if (result.summary && this.options.includeSummary) {
      output.summary = result.summary;
    }

    if (this.options.pretty) {
      return JSON.stringify(output, null, this.options.indent);
    }
    return JSON.stringify(output);
  }
}

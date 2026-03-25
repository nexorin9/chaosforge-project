/**
 * ChaosForge Core
 * 医院业务与医疗信息化工具集
 */

import { loadJson } from './loaders/json-loader.js';
import { loadCsv } from './loaders/csv-loader.js';
import { loadExcel, getExcelSheets } from './loaders/excel-loader.js';
import { validateData, preprocessData, ValidationRule } from './validation.js';
import { createAnalyzer } from './engine/analyzer.js';
import type { AnalysisOptions, AnalyzerConfig } from './engine/types.js';
import { createLogger } from './logger.js';

// 创建核心模块日志记录器
const logger = createLogger('CORE');

export interface DataSource {
  type: 'json' | 'csv' | 'excel';
  path: string;
  options?: {
    validation?: ValidationRule[];
    preprocessing?: {
      trimStrings?: boolean;
      removeEmpty?: boolean;
      convertTypes?: Record<string, 'string' | 'number' | 'boolean' | 'date'>;
    };
    csv?: {
      delimiter?: string;
      columns?: boolean | string[];
    };
    excel?: {
      sheetIndex?: number;
      sheetName?: string;
    };
  };
}

export interface DataLoadResult {
  success: boolean;
  data?: unknown[];
  rawData?: unknown;
  errors?: string[];
  warnings?: string[];
  metadata?: {
    recordCount?: number;
    fields?: string[];
    sheets?: string[];
  };
}

export interface AnalysisResult {
  success: boolean;
  data?: unknown;
  errors?: string[];
  warnings?: string[];
  groups?: unknown[];
  statistics?: unknown[];
  summary?: {
    totalRecords: number;
    filteredRecords: number;
    groupedRecords: number;
    computedFields: string[];
  };
}

/**
 * 加载数据源
 */
export async function loadData(source: DataSource): Promise<DataLoadResult> {
  const { type, path, options } = source;
  const errors: string[] = [];
  const warnings: string[] = [];

  logger.debug(`开始加载数据源: type=${type}, path=${path}`, 'loadData');

  try {
    let data: unknown[];
    let metadata: DataLoadResult['metadata'] = {};

    switch (type) {
      case 'json': {
        const rawData = await loadJson({ path });
        data = Array.isArray(rawData) ? rawData : [rawData];
        metadata.recordCount = data.length;
        break;
      }

      case 'csv': {
        const csvOptions = options?.csv || {};
        const rawData = await loadCsv({
          path,
          ...csvOptions
        });
        data = rawData;
        metadata.recordCount = data.length;
        if (data.length > 0 && typeof data[0] === 'object') {
          metadata.fields = Object.keys(data[0] as object);
        }
        break;
      }

      case 'excel': {
        const excelOptions = options?.excel || {};
        const sheets = await getExcelSheets(path);
        metadata.sheets = sheets;

        const rawData = await loadExcel({
          path,
          ...excelOptions
        });
        data = rawData;
        metadata.recordCount = data.length;
        if (data.length > 0 && typeof data[0] === 'object') {
          metadata.fields = Object.keys(data[0] as object);
        }
        break;
      }

      default:
        return {
          success: false,
          errors: [`不支持的数据类型: ${type}`]
        };
    }

    // 数据验证
    if (options?.validation && options.validation.length > 0) {
      const { validRecords, invalidRecords } = validateData(data, options.validation);
      if (invalidRecords.length > 0) {
        warnings.push(`数据验证: ${invalidRecords.length} 条记录验证失败`);
        errors.push(...invalidRecords.map(r => `记录错误: ${r.errors.map(e => e.message).join(', ')}`));
      }
      data = validRecords;
    }

    // 数据预处理
    if (options?.preprocessing) {
      data = preprocessData(data, options.preprocessing) as unknown[];
    }

    return {
      success: true,
      data,
      rawData: data,
      warnings: warnings.length > 0 ? warnings : undefined,
      errors: errors.length > 0 ? errors : undefined,
      metadata
    };
  } catch (error) {
    logger.error(`数据加载失败: ${(error as Error).message}`, 'loadData');
    return {
      success: false,
      errors: [(error as Error).message]
    };
  }
}

/**
 * 执行分析
 */
export async function analyze(
  data: unknown,
  options?: AnalysisOptions,
  config?: AnalyzerConfig
): Promise<AnalysisResult> {
  try {
    const records = Array.isArray(data) ? data : [data];
    const analyzer = createAnalyzer(records, config);
    const result = analyzer.analyze(options || {});

    return {
      success: result.success,
      data: result.data,
      errors: result.context.errors.length > 0 ? result.context.errors : undefined,
      warnings: result.context.warnings.length > 0 ? result.context.warnings : undefined,
      groups: result.groups,
      statistics: result.statistics,
      summary: result.summary
    };
  } catch (error) {
    logger.error(`数据分析失败: ${(error as Error).message}`, 'analyze');
    return {
      success: false,
      errors: [(error as Error).message]
    };
  }
}

/**
 * 快速统计
 */
export async function quickStats(data: unknown, field: string): Promise<unknown> {
  const records = Array.isArray(data) ? data : [data];
  const analyzer = createAnalyzer(records);
  return analyzer.quickStats(field);
}

/**
 * 快速分组聚合
 */
export async function quickGroup(
  data: unknown,
  groupField: string,
  aggField: string,
  aggFunc: 'count' | 'sum' | 'avg' | 'min' | 'max' | 'distinct'
): Promise<unknown[]> {
  const records = Array.isArray(data) ? data : [data];
  const analyzer = createAnalyzer(records);
  return analyzer.quickGroup(groupField, aggField, aggFunc);
}

/**
 * 生成报告
 */
export async function generateReport(
  result: AnalysisResult,
  format: 'text' | 'json' | 'csv' | 'html' | 'markdown' = 'text'
): Promise<string> {
  const data = Array.isArray(result.data)
    ? result.data as Record<string, unknown>[]
    : [];

  const { ReportGenerator } = await import('./report/generator.js');
  const generator = new ReportGenerator(data, { format });
  const report = generator.generate(format);

  if (!report.success || !report.content) {
    return JSON.stringify({ error: report.errors }, null, 2);
  }

  return report.content;
}

// 导出子模块
export { loadJson, loadCsv, loadExcel, getExcelSheets } from './loaders/index.js';
export { validateData, preprocessData, validateRecord } from './validation.js';
export type { ValidationRule, ValidationResult, ValidationError } from './validation.js';

// 导出分析引擎
export { createAnalyzer, Analyzer } from './engine/analyzer.js';
export { FilterEngine } from './engine/filter.js';
export { StatisticsEngine } from './engine/statistics.js';
export { GroupEngine } from './engine/group.js';
export { AggregationEngine } from './engine/aggregation.js';
export type {
  FilterCriteria,
  GroupConfig,
  AggregationResult,
  GroupResult,
  StatisticsResult,
  AnalysisContext,
  AnalysisOptions,
  AnalyzerConfig
} from './engine/types.js';

// 导出报告生成器
export {
  ReportGenerator,
  createReportGenerator,
  TextFormatter,
  JsonFormatter,
  CsvFormatter,
  HtmlFormatter,
  MarkdownFormatter
} from './report/index.js';
export type {
  ReportConfig,
  ReportSection,
  ReportOptions,
  ReportResult,
  TableReportOptions,
  CsvReportOptions,
  JsonReportOptions,
  HtmlReportOptions,
  MarkdownReportOptions
} from './report/index.js';

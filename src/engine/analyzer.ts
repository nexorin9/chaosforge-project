/**
 * 分析器
 */

import type {
  AnalysisContext,
  AnalysisOptions,
  AnalyzerConfig,
  GroupResult,
  StatisticsResult
} from './types.js';
import { FilterEngine } from './filter.js';
import { GroupEngine } from './group.js';
import { StatisticsEngine } from './statistics.js';

export interface AnalyzerResult {
  success: boolean;
  context: AnalysisContext;
  data?: unknown[];
  groups?: GroupResult[];
  statistics?: StatisticsResult[];
  aggregations?: { field: string; function: string; value: number }[];
  summary?: {
    totalRecords: number;
    filteredRecords: number;
    groupedRecords: number;
    computedFields: string[];
  };
}

export class Analyzer {
  private data: unknown[];
  private context: AnalysisContext;
  private config: AnalyzerConfig;

  constructor(data: unknown[], config: AnalyzerConfig = {}) {
    this.data = data;
    this.config = {
      strictMode: config.strictMode ?? false,
      ignoreErrors: config.ignoreErrors ?? false,
      defaultAggregation: config.defaultAggregation ?? 'count'
    };
    this.context = {
      data: data,
      errors: [],
      warnings: []
    };
  }

  /**
   * 执行完整分析
   */
  analyze(options: AnalysisOptions): AnalyzerResult {
    try {
      let processedData = [...this.context.data];

      // 1. 过滤
      if (options.filters && options.filters.length > 0) {
        processedData = FilterEngine.filter(processedData, options.filters);
        this.context.filteredData = processedData;
      }

      // 2. 排序
      if (options.sort) {
        processedData = this.sort(processedData, options.sort.field, options.sort.order);
      }

      // 3. 分页
      if (options.offset) {
        processedData = processedData.slice(options.offset);
      }
      if (options.limit) {
        processedData = processedData.slice(0, options.limit);
      }

      // 4. 分组
      let groups: GroupResult[] | undefined;
      if (options.groups && options.groups.length > 0) {
        groups = GroupEngine.group(processedData, options.groups);
        this.context.groupedData = groups;
      }

      // 5. 统计
      let statistics: StatisticsResult[] | undefined;
      if (options.statistics && options.statistics.length > 0) {
        statistics = StatisticsEngine.computeMultipleStatistics(processedData, options.statistics);
        this.context.statistics = statistics;
      }

      // 6. 聚合
      let aggregations: { field: string; function: string; value: number }[] | undefined;

      return {
        success: true,
        context: this.context,
        data: processedData,
        groups,
        statistics,
        aggregations,
        summary: {
          totalRecords: this.context.data.length,
          filteredRecords: processedData.length,
          groupedRecords: groups ? groups.length : processedData.length,
          computedFields: [
            ...(statistics ? statistics.map(s => s.field) : []),
            ...(aggregations ? aggregations.map(a => a.field) : [])
          ]
        }
      };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : '未知错误';
      this.context.errors.push(errorMessage);

      if (this.config.strictMode) {
        throw error;
      }

      return {
        success: false,
        context: this.context
      };
    }
  }

  /**
   * 快速统计
   */
  quickStats(field: string): StatisticsResult | null {
    return StatisticsEngine.computeStatistics(this.context.data, field);
  }

  /**
   * 快速过滤
   */
  quickFilter(filters: AnalysisOptions['filters']): unknown[] {
    return FilterEngine.filter(this.context.data, filters || []);
  }

  /**
   * 快速分组聚合
   */
  quickGroup(groupField: string, aggField: string, aggFunc: 'count' | 'sum' | 'avg' | 'min' | 'max' | 'distinct'): GroupResult[] {
    return GroupEngine.group(this.context.data, [{
      field: groupField,
      aggregations: [{
        field: aggField,
        function: aggFunc,
        alias: `${aggField}_${aggFunc}`
      }]
    }]);
  }

  /**
   * 获取上下文
   */
  getContext(): AnalysisContext {
    return this.context;
  }

  /**
   * 排序
   */
  private sort(data: unknown[], field: string, order: 'asc' | 'desc'): unknown[] {
    return [...data].sort((a, b) => {
      if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) {
        return 0;
      }
      const aVal = (a as Record<string, unknown>)[field];
      const bVal = (b as Record<string, unknown>)[field];

      if (aVal === bVal) return 0;
      if (aVal === null || aVal === undefined) return 1;
      if (bVal === null || bVal === undefined) return -1;

      const comparison = aVal < bVal ? -1 : 1;
      return order === 'asc' ? comparison : -comparison;
    });
  }
}

/**
 * 创建分析器
 */
export function createAnalyzer(data: unknown[], config?: AnalyzerConfig): Analyzer {
  return new Analyzer(data, config);
}

/**
 * 分析引擎类型定义
 */

/**
 * 过滤条件
 */
export interface FilterCriteria {
  field: string;
  operator: 'eq' | 'ne' | 'gt' | 'gte' | 'lt' | 'lte' | 'contains' | 'startsWith' | 'endsWith' | 'in' | 'notIn' | 'between' | 'isNull' | 'isNotNull';
  value?: unknown;
  values?: unknown[];
}

/**
 * 分组配置
 */
export interface GroupConfig {
  field: string;
  aggregations?: {
    field: string;
    function: 'count' | 'sum' | 'avg' | 'min' | 'max' | 'first' | 'last' | 'distinct';
    alias?: string;
  }[];
}

/**
 * 聚合结果
 */
export interface AggregationResult {
  field: string;
  function: string;
  value: number;
}

/**
 * 分组结果
 */
export interface GroupResult {
  groupKey: string;
  groups?: Record<string, AggregationResult[]>;
  count: number;
  data?: unknown[];
}

/**
 * 统计结果
 */
export interface StatisticsResult {
  field: string;
  count: number;
  sum: number;
  avg: number;
  min: number;
  max: number;
  stdDev?: number;
  variance?: number;
  missing: number;
}

/**
 * 分析上下文
 */
export interface AnalysisContext {
  data: unknown[];
  filteredData?: unknown[];
  groupedData?: GroupResult[];
  statistics?: StatisticsResult[];
  errors: string[];
  warnings: string[];
}

/**
 * 分析选项
 */
export interface AnalysisOptions {
  filters?: FilterCriteria[];
  groups?: GroupConfig[];
  statistics?: string[];
  sort?: {
    field: string;
    order: 'asc' | 'desc';
  };
  limit?: number;
  offset?: number;
}

/**
 * 分析器配置
 */
export interface AnalyzerConfig {
  strictMode?: boolean;
  ignoreErrors?: boolean;
  defaultAggregation?: 'count' | 'sum' | 'avg';
}

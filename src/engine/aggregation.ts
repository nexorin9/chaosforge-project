/**
 * 聚合引擎
 */

import type { AggregationResult } from './types.js';

export class AggregationEngine {
  /**
   * 执行单字段聚合
   */
  static aggregate(
    data: unknown[],
    field: string,
    func: 'count' | 'sum' | 'avg' | 'min' | 'max' | 'distinct'
  ): AggregationResult {
    let value: number;

    switch (func) {
      case 'count':
        value = data.filter(d => typeof d === 'object' && d !== null).length;
        break;

      case 'sum':
        value = this.sum(data, field);
        break;

      case 'avg':
        value = this.avg(data, field);
        break;

      case 'min':
        value = this.min(data, field);
        break;

      case 'max':
        value = this.max(data, field);
        break;

      case 'distinct':
        value = this.distinct(data, field);
        break;

      default:
        value = 0;
    }

    return { field, function: func, value };
  }

  /**
   * 执行多字段聚合
   */
  static aggregateMultiple(
    data: unknown[],
    aggregations: { field: string; function: 'count' | 'sum' | 'avg' | 'min' | 'max' | 'distinct' }[]
  ): AggregationResult[] {
    return aggregations.map(agg => this.aggregate(data, agg.field, agg.function));
  }

  private static sum(data: unknown[], field: string): number {
    let total = 0;
    for (const record of data) {
      if (typeof record === 'object' && record !== null) {
        const value = (record as Record<string, unknown>)[field];
        if (typeof value === 'number') {
          total += value;
        }
      }
    }
    return total;
  }

  private static avg(data: unknown[], field: string): number {
    const values: number[] = [];
    for (const record of data) {
      if (typeof record === 'object' && record !== null) {
        const value = (record as Record<string, unknown>)[field];
        if (typeof value === 'number') {
          values.push(value);
        }
      }
    }
    return values.length > 0 ? values.reduce((a, b) => a + b, 0) / values.length : 0;
  }

  private static min(data: unknown[], field: string): number {
    const values: number[] = [];
    for (const record of data) {
      if (typeof record === 'object' && record !== null) {
        const value = (record as Record<string, unknown>)[field];
        if (typeof value === 'number') {
          values.push(value);
        }
      }
    }
    return values.length > 0 ? Math.min(...values) : 0;
  }

  private static max(data: unknown[], field: string): number {
    const values: number[] = [];
    for (const record of data) {
      if (typeof record === 'object' && record !== null) {
        const value = (record as Record<string, unknown>)[field];
        if (typeof value === 'number') {
          values.push(value);
        }
      }
    }
    return values.length > 0 ? Math.max(...values) : 0;
  }

  private static distinct(data: unknown[], field: string): number {
    const values = new Set<unknown>();
    for (const record of data) {
      if (typeof record === 'object' && record !== null) {
        values.add((record as Record<string, unknown>)[field]);
      }
    }
    return values.size;
  }
}

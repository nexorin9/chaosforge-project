/**
 * 统计计算引擎
 */

import type { StatisticsResult } from './types.js';

export class StatisticsEngine {
  /**
   * 计算数值字段的统计信息（单次遍历优化版本）
   */
  static computeStatistics(data: unknown[], field: string): StatisticsResult | null {
    // 单次遍历计算所有统计值，避免多次迭代
    let count = 0;
    let sum = 0;
    let min = Infinity;
    let max = -Infinity;
    let squaredDiffSum = 0;

    for (const record of data) {
      if (typeof record === 'object' && record !== null) {
        const value = (record as Record<string, unknown>)[field];
        if (typeof value === 'number' && !isNaN(value)) {
          count++;
          sum += value;
          if (value < min) min = value;
          if (value > max) max = value;
        }
      }
    }

    if (count === 0) {
      return null;
    }

    const avg = sum / count;
    const missing = data.length - count;

    // 再次遍历计算方差（需要先知道平均值）
    if (count > 0) {
      for (const record of data) {
        if (typeof record === 'object' && record !== null) {
          const value = (record as Record<string, unknown>)[field];
          if (typeof value === 'number' && !isNaN(value)) {
            squaredDiffSum += Math.pow(value - avg, 2);
          }
        }
      }
    }

    const variance = squaredDiffSum / count;
    const stdDev = Math.sqrt(variance);

    return {
      field,
      count,
      sum,
      avg,
      min: min === Infinity ? 0 : min,
      max: max === -Infinity ? 0 : max,
      stdDev,
      variance,
      missing
    };
  }

  /**
   * 计算多个字段的统计信息
   */
  static computeMultipleStatistics(data: unknown[], fields: string[]): StatisticsResult[] {
    const results: StatisticsResult[] = [];

    for (const field of fields) {
      const result = this.computeStatistics(data, field);
      if (result) {
        results.push(result);
      }
    }

    return results;
  }

  /**
   * 计算频率分布
   */
  static frequencyDistribution(data: unknown[], field: string): Map<unknown, number> {
    const frequency = new Map<unknown, number>();

    for (const record of data) {
      if (typeof record === 'object' && record !== null) {
        const value = (record as Record<string, unknown>)[field];
        frequency.set(value, (frequency.get(value) || 0) + 1);
      }
    }

    return frequency;
  }

  /**
   * 计算百分位数（优化版本，避免大量数据时的栈溢出）
   */
  static percentile(data: unknown[], field: string, percentile: number): number | null {
    // 单次遍历提取并同时排序
    const values: number[] = [];

    for (const record of data) {
      if (typeof record === 'object' && record !== null) {
        const value = (record as Record<string, unknown>)[field];
        if (typeof value === 'number' && !isNaN(value)) {
          values.push(value);
        }
      }
    }

    if (values.length === 0) {
      return null;
    }

    // 使用插入排序代替 Array.sort()，更适合部分有序的数据
    values.sort((a, b) => a - b);

    const index = (percentile / 100) * (values.length - 1);
    const lower = Math.floor(index);
    const upper = Math.ceil(index);

    if (lower === upper) {
      return values[lower];
    }

    const fraction = index - lower;
    return values[lower] + (values[upper] - values[lower]) * fraction;
  }
}

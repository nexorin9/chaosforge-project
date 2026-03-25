/**
 * 分组引擎
 */

import type { GroupConfig, GroupResult } from './types.js';

export class GroupEngine {
  /**
   * 按字段分组数据
   */
  static group(data: unknown[], config: GroupConfig[]): GroupResult[] {
    if (!config || config.length === 0) {
      return [{
        groupKey: 'all',
        count: data.length,
        data
      }];
    }

    // 支持单层分组和嵌套分组，这里实现单层分组
    const primaryGroup = config[0];
    const groups = new Map<unknown, unknown[]>();

    // 分组
    for (const record of data) {
      if (typeof record !== 'object' || record === null) {
        continue;
      }

      const key = (record as Record<string, unknown>)[primaryGroup.field];
      if (!groups.has(key)) {
        groups.set(key, []);
      }
      groups.get(key)!.push(record);
    }

    const results: GroupResult[] = [];

    for (const [groupKey, groupData] of groups) {
      const result: GroupResult = {
        groupKey: String(groupKey),
        count: groupData.length
      };

      // 执行聚合计算
      if (primaryGroup.aggregations && primaryGroup.aggregations.length > 0) {
        result.groups = {};

        for (const agg of primaryGroup.aggregations) {
          const aggResult = this.aggregate(groupData, agg);
          const alias = agg.alias || `${agg.field}_${agg.function}`;
          result.groups[alias] = [{
            field: agg.field,
            function: agg.function,
            value: aggResult
          }];
        }
      }

      results.push(result);
    }

    return results;
  }

  /**
   * 执行聚合计算（单次遍历优化版本）
   */
  private static aggregate(
    data: unknown[],
    agg: { field: string; function: 'count' | 'sum' | 'avg' | 'min' | 'max' | 'first' | 'last' | 'distinct' }
  ): number {
    // 单次遍历计算所有聚合值
    let count = 0;
    let sum = 0;
    let min = Infinity;
    let max = -Infinity;
    let first: number | null = null;
    let last: number | null = null;
    const distinctSet = new Set<unknown>();

    for (const record of data) {
      if (typeof record === 'object' && record !== null) {
        const value = (record as Record<string, unknown>)[agg.field];
        count++;
        distinctSet.add(value);

        if (first === null) {
          first = value as number;
        }
        last = value as number;

        if (typeof value === 'number') {
          sum += value;
          if (value < min) min = value;
          if (value > max) max = value;
        }
      }
    }

    switch (agg.function) {
      case 'count':
        return count;

      case 'sum':
        return sum;

      case 'avg':
        // 计算数值个数
        let numCount = 0;
        for (const record of data) {
          if (typeof record === 'object' && record !== null) {
            const value = (record as Record<string, unknown>)[agg.field];
            if (typeof value === 'number') numCount++;
          }
        }
        return numCount > 0 ? sum / numCount : 0;

      case 'min':
        return min === Infinity ? 0 : min;

      case 'max':
        return max === -Infinity ? 0 : max;

      case 'first':
        return first ?? 0;

      case 'last':
        return last ?? 0;

      case 'distinct':
        return distinctSet.size;

      default:
        return 0;
    }
  }
}

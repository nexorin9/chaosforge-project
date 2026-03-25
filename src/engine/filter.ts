/**
 * 过滤引擎
 */

import type { FilterCriteria } from './types.js';

export class FilterEngine {
  /**
   * 执行数据过滤
   */
  static filter(data: unknown[], criteria: FilterCriteria[]): unknown[] {
    if (!criteria || criteria.length === 0) {
      return data;
    }

    return data.filter(record => {
      if (typeof record !== 'object' || record === null) {
        return false;
      }

      return criteria.every(c => this.evaluateCondition(record as Record<string, unknown>, c));
    });
  }

  /**
   * 评估单个条件
   */
  private static evaluateCondition(record: Record<string, unknown>, criteria: FilterCriteria): boolean {
    const value = record[criteria.field];

    switch (criteria.operator) {
      case 'eq':
        return value === criteria.value;

      case 'ne':
        return value !== criteria.value;

      case 'gt':
        return typeof value === 'number' && typeof criteria.value === 'number' && value > criteria.value;

      case 'gte':
        return typeof value === 'number' && typeof criteria.value === 'number' && value >= criteria.value;

      case 'lt':
        return typeof value === 'number' && typeof criteria.value === 'number' && value < criteria.value;

      case 'lte':
        return typeof value === 'number' && typeof criteria.value === 'number' && value <= criteria.value;

      case 'contains':
        return typeof value === 'string' && typeof criteria.value === 'string' && value.includes(criteria.value);

      case 'startsWith':
        return typeof value === 'string' && typeof criteria.value === 'string' && value.startsWith(criteria.value);

      case 'endsWith':
        return typeof value === 'string' && typeof criteria.value === 'string' && value.endsWith(criteria.value);

      case 'in':
        return criteria.values !== undefined && criteria.values.includes(value);

      case 'notIn':
        return criteria.values !== undefined && !criteria.values.includes(value);

      case 'between':
        if (typeof value === 'number' && Array.isArray(criteria.values) && criteria.values.length === 2) {
          const [min, max] = criteria.values;
          if (typeof min === 'number' && typeof max === 'number') {
            return value >= min && value <= max;
          }
        }
        return false;

      case 'isNull':
        return value === null || value === undefined;

      case 'isNotNull':
        return value !== null && value !== undefined;

      default:
        return true;
    }
  }
}

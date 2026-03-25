/**
 * 数据验证测试
 */

import { describe, it, expect } from 'vitest';

describe('Validation', () => {
  // 简单数据验证测试
  const validateRequired = (data: Record<string, unknown>, fields: string[]): string[] => {
    const errors: string[] = [];
    for (const field of fields) {
      if (data[field] === undefined || data[field] === null || data[field] === '') {
        errors.push(`字段 ${field} 为必填项`);
      }
    }
    return errors;
  };

  const validateType = (data: Record<string, unknown>, field: string, type: string): boolean => {
    const value = data[field];
    if (value === undefined || value === null) return true;

    switch (type) {
      case 'string':
        return typeof value === 'string';
      case 'number':
        return typeof value === 'number';
      case 'boolean':
        return typeof value === 'boolean';
      default:
        return true;
    }
  };

  const validateRange = (data: Record<string, unknown>, field: string, min: number, max: number): boolean => {
    const value = data[field];
    if (typeof value !== 'number') return false;
    return value >= min && value <= max;
  };

  it('应该正确验证必填字段', () => {
    const data = { name: '张三', age: 25 };
    const errors = validateRequired(data, ['name', 'age', 'email']);

    expect(errors.length).toBe(1);
    expect(errors[0]).toContain('email');
  });

  it('应该正确验证数据类型 - 字符串', () => {
    expect(validateType({ name: '张三' }, 'name', 'string')).toBe(true);
    expect(validateType({ name: 123 }, 'name', 'string')).toBe(false);
  });

  it('应该正确验证数据类型 - 数字', () => {
    expect(validateType({ age: 25 }, 'age', 'number')).toBe(true);
    expect(validateType({ age: '25' }, 'age', 'number')).toBe(false);
  });

  it('应该正确验证数值范围', () => {
    expect(validateRange({ score: 85 }, 'score', 0, 100)).toBe(true);
    expect(validateRange({ score: 150 }, 'score', 0, 100)).toBe(false);
    expect(validateRange({ score: -10 }, 'score', 0, 100)).toBe(false);
  });

  it('应该正确验证复杂数据', () => {
    const data = [
      { name: '张三', age: 25, score: 85 },
      { name: '李四', age: 30, score: 92 }
    ];

    const errors: string[] = [];
    for (const item of data) {
      errors.push(...validateRequired(item, ['name', 'age', 'score']));
      if (!validateType(item, 'age', 'number')) {
        errors.push('age 类型错误');
      }
      if (!validateRange(item, 'score', 0, 100)) {
        errors.push('score 超出范围');
      }
    }

    expect(errors.length).toBe(0);
  });
});

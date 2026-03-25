/**
 * API 参数验证中间件
 */

import { Request, Response, NextFunction } from 'express';

export interface ValidationError {
  field: string;
  message: string;
}

export interface ValidationSchema {
  [key: string]: {
    type?: 'string' | 'number' | 'boolean' | 'object' | 'array';
    required?: boolean;
    min?: number;
    max?: number;
    enum?: string[];
    custom?: (value: unknown) => boolean | string;
  };
}

export function validateBody(schema: ValidationSchema) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const errors: ValidationError[] = [];

    for (const [field, rules] of Object.entries(schema)) {
      const value = req.body[field];

      // 必填检查
      if (rules.required && (value === undefined || value === null)) {
        errors.push({
          field,
          message: `字段 "${field}" 为必填项`
        });
        continue;
      }

      // 如果值为空且不是必填，跳过
      if (value === undefined || value === null) {
        continue;
      }

      // 类型检查
      if (rules.type) {
        const actualType = Array.isArray(value) ? 'array' : typeof value;
        if (actualType !== rules.type) {
          errors.push({
            field,
            message: `字段 "${field}" 类型错误，期望 ${rules.type}，实际 ${actualType}`
          });
          continue;
        }
      }

      // 数值范围检查
      if (rules.type === 'number' && typeof value === 'number') {
        if (rules.min !== undefined && value < rules.min) {
          errors.push({
            field,
            message: `字段 "${field}" 值 ${value} 小于最小值 ${rules.min}`
          });
        }
        if (rules.max !== undefined && value > rules.max) {
          errors.push({
            field,
            message: `字段 "${field}" 值 ${value} 大于最大值 ${rules.max}`
          });
        }
      }

      // 字符串长度检查
      if (rules.type === 'string' && typeof value === 'string') {
        if (rules.min !== undefined && value.length < rules.min) {
          errors.push({
            field,
            message: `字段 "${field}" 长度 ${value.length} 小于最小长度 ${rules.min}`
          });
        }
        if (rules.max !== undefined && value.length > rules.max) {
          errors.push({
            field,
            message: `字段 "${field}" 长度 ${value.length} 大于最大长度 ${rules.max}`
          });
        }
      }

      // 枚举检查
      if (rules.enum && !rules.enum.includes(value as string)) {
        errors.push({
          field,
          message: `字段 "${field}" 值必须是 [${rules.enum.join(', ')}] 之一`
        });
      }

      // 自定义验证
      if (rules.custom) {
        const result = rules.custom(value);
        if (result !== true) {
          const message = typeof result === 'string' ? result : `字段 "${field}" 验证失败`;
          errors.push({ field, message });
        }
      }
    }

    if (errors.length > 0) {
      res.status(400).json({
        success: false,
        errors
      });
      return;
    }

    next();
  };
}

export function validateQuery(schema: ValidationSchema) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const errors: ValidationError[] = [];

    for (const [field, rules] of Object.entries(schema)) {
      const value = req.query[field];

      // 如果值为空且不是必填，跳过
      if (value === undefined || value === null || value === '') {
        if (rules.required) {
          errors.push({
            field,
            message: `查询参数 "${field}" 为必填项`
          });
        }
        continue;
      }

      // 类型检查（query 参数都是 string）
      if (rules.type === 'number') {
        const numValue = Number(value);
        if (isNaN(numValue)) {
          errors.push({
            field,
            message: `查询参数 "${field}" 必须是数字`
          });
          continue;
        }
        if (rules.min !== undefined && numValue < rules.min) {
          errors.push({
            field,
            message: `查询参数 "${field}" 值 ${numValue} 小于最小值 ${rules.min}`
          });
        }
        if (rules.max !== undefined && numValue > rules.max) {
          errors.push({
            field,
            message: `查询参数 "${field}" 值 ${numValue} 大于最大长度 ${rules.max}`
          });
        }
      }

      if (rules.type === 'string' && rules.enum) {
        if (!rules.enum.includes(value as string)) {
          errors.push({
            field,
            message: `查询参数 "${field}" 值必须是 [${rules.enum.join(', ')}] 之一`
          });
        }
      }
    }

    if (errors.length > 0) {
      res.status(400).json({
        success: false,
        errors
      });
      return;
    }

    next();
  };
}
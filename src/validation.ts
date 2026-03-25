/**
 * 数据验证与预处理
 */

export interface ValidationRule {
  field: string;
  type?: 'string' | 'number' | 'boolean' | 'object' | 'array' | 'date';
  required?: boolean;
  min?: number;
  max?: number;
  pattern?: RegExp;
  custom?: (value: unknown) => boolean | string;
}

export interface ValidationError {
  field: string;
  message: string;
}

export interface ValidationResult {
  valid: boolean;
  errors: ValidationError[];
  warnings: string[];
}

/**
 * 验证单条数据
 */
export function validateRecord(
  record: Record<string, unknown>,
  rules: ValidationRule[]
): ValidationResult {
  const errors: ValidationError[] = [];
  const warnings: string[] = [];

  for (const rule of rules) {
    const value = record[rule.field];

    // 必填检查
    if (rule.required && (value === undefined || value === null || value === '')) {
      errors.push({
        field: rule.field,
        message: `字段 "${rule.field}" 为必填项`
      });
      continue;
    }

    // 如果值为空且不是必填，跳过后续检查
    if (value === undefined || value === null || value === '') {
      continue;
    }

    // 类型检查
    if (rule.type) {
      const actualType = Array.isArray(value) ? 'array' : typeof value;
      if (actualType !== rule.type) {
        errors.push({
          field: rule.field,
          message: `字段 "${rule.field}" 类型错误，期望 ${rule.type}，实际 ${actualType}`
        });
        continue;
      }
    }

    // 数值范围检查
    if (rule.type === 'number' && typeof value === 'number') {
      if (rule.min !== undefined && value < rule.min) {
        errors.push({
          field: rule.field,
          message: `字段 "${rule.field}" 值 ${value} 小于最小值 ${rule.min}`
        });
      }
      if (rule.max !== undefined && value > rule.max) {
        errors.push({
          field: rule.field,
          message: `字段 "${rule.field}" 值 ${value} 大于最大值 ${rule.max}`
        });
      }
    }

    // 字符串长度检查
    if (rule.type === 'string' && typeof value === 'string') {
      if (rule.min !== undefined && value.length < rule.min) {
        errors.push({
          field: rule.field,
          message: `字段 "${rule.field}" 长度 ${value.length} 小于最小长度 ${rule.min}`
        });
      }
      if (rule.max !== undefined && value.length > rule.max) {
        errors.push({
          field: rule.field,
          message: `字段 "${rule.field}" 长度 ${value.length} 大于最大长度 ${rule.max}`
        });
      }
      if (rule.pattern && !rule.pattern.test(value)) {
        errors.push({
          field: rule.field,
          message: `字段 "${rule.field}" 格式不符合要求`
        });
      }
    }

    // 自定义验证
    if (rule.custom) {
      const result = rule.custom(value);
      if (result !== true) {
        const message = typeof result === 'string' ? result : `字段 "${rule.field}" 自定义验证失败`;
        errors.push({ field: rule.field, message });
      }
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings
  };
}

/**
 * 批量验证数据
 */
export function validateData(
  data: unknown[],
  rules: ValidationRule[]
): { validRecords: unknown[]; invalidRecords: { record: unknown; errors: ValidationError[] }[] } {
  const validRecords: unknown[] = [];
  const invalidRecords: { record: unknown; errors: ValidationError[] }[] = [];

  for (const record of data) {
    if (typeof record === 'object' && record !== null) {
      const result = validateRecord(record as Record<string, unknown>, rules);
      if (result.valid) {
        validRecords.push(record);
      } else {
        invalidRecords.push({ record, errors: result.errors });
      }
    } else {
      invalidRecords.push({
        record,
        errors: [{ field: '_root', message: '数据项不是有效的对象' }]
      });
    }
  }

  return { validRecords, invalidRecords };
}

/**
 * 数据类型转换
 */
export function preprocessData(data: unknown[], options?: {
  trimStrings?: boolean;
  removeEmpty?: boolean;
  convertTypes?: Record<string, 'string' | 'number' | 'boolean' | 'date'>;
}): unknown[] {
  const { trimStrings = true, removeEmpty = false, convertTypes } = options || {};

  return data.map(record => {
    if (typeof record !== 'object' || record === null) {
      return record;
    }

    const processed: Record<string, unknown> = {};

    for (const [key, value] of Object.entries(record)) {
      let processedValue = value;

      // 去除字符串首尾空白
      if (trimStrings && typeof value === 'string') {
        processedValue = value.trim();
      }

      // 移除空值
      if (removeEmpty && (processedValue === '' || processedValue === null || processedValue === undefined)) {
        continue;
      }

      // 类型转换
      if (convertTypes && convertTypes[key]) {
        const targetType = convertTypes[key];
        try {
          switch (targetType) {
            case 'number':
              processedValue = Number(processedValue);
              if (isNaN(processedValue as number)) {
                processedValue = 0;
              }
              break;
            case 'boolean':
              if (typeof processedValue === 'string') {
                processedValue = processedValue.toLowerCase() === 'true' || processedValue === '1';
              } else {
                processedValue = Boolean(processedValue);
              }
              break;
            case 'date':
              const date = new Date(processedValue as string | number);
              processedValue = isNaN(date.getTime()) ? null : date.toISOString();
              break;
            case 'string':
              processedValue = String(processedValue);
              break;
          }
        } catch {
          // 转换失败，保留原值
        }
      }

      processed[key] = processedValue;
    }

    return processed;
  });
}
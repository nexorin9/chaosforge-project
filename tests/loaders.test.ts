/**
 * 数据加载器测试
 */

import { describe, it, expect, beforeAll } from 'vitest';
import { writeFileSync, mkdirSync, rmSync } from 'fs';
import { resolve } from 'path';
import { loadJson } from '../src/loaders/json-loader.js';
import { loadCsv } from '../src/loaders/csv-loader.js';
import { loadExcel, getExcelSheets } from '../src/loaders/excel-loader.js';

const testDataDir = resolve('./tests/data');

beforeAll(() => {
  // 创建测试数据目录
  mkdirSync(testDataDir, { recursive: true });
});

describe('JSON Loader', () => {
  const testJsonFile = resolve(testDataDir, 'test.json');
  const invalidJsonFile = resolve(testDataDir, 'invalid.json');

  it('应该正确加载 JSON 文件', async () => {
    const testData = { name: '测试', value: 123, items: [1, 2, 3] };
    writeFileSync(testJsonFile, JSON.stringify(testData));

    const result = await loadJson({ path: testJsonFile });

    expect(result).toEqual(testData);
    expect((result as any).name).toBe('测试');
    expect((result as any).value).toBe(123);
    expect((result as any).items).toHaveLength(3);
  });

  it('应该正确解析 JSON 数组', async () => {
    const testArray = [{ id: 1 }, { id: 2 }, { id: 3 }];
    writeFileSync(testJsonFile, JSON.stringify(testArray));

    const result = await loadJson({ path: testJsonFile });

    expect(Array.isArray(result)).toBe(true);
    expect((result as any[]).length).toBe(3);
  });

  it('应该抛出错误处理无效 JSON 语法', async () => {
    writeFileSync(invalidJsonFile, '{ invalid json }');

    await expect(loadJson({ path: invalidJsonFile })).rejects.toThrow(/JSON 解析失败/);
  });

  it('应该抛出错误处理不存在的文件', async () => {
    await expect(loadJson({ path: './non-existent-file.json' })).rejects.toThrow();
  });
});

describe('CSV Loader', () => {
  const testCsvFile = resolve(testDataDir, 'test.csv');

  it('应该正确加载 CSV 文件', async () => {
    const csvContent = 'name,age,city\n张三,25,北京\n李四,30,上海';
    writeFileSync(testCsvFile, csvContent);

    const result = await loadCsv({ path: testCsvFile });

    expect(Array.isArray(result)).toBe(true);
    expect(result.length).toBe(2);
    expect((result[0] as any).name).toBe('张三');
    expect((result[0] as any).age).toBe(25);
    expect((result[0] as any).city).toBe('北京');
  });

  it('应该支持自定义分隔符', async () => {
    const csvContent = 'name;age;city\n张三;25;北京';
    writeFileSync(testCsvFile, csvContent);

    const result = await loadCsv({ path: testCsvFile, delimiter: ';' });

    expect((result[0] as any).name).toBe('张三');
    expect((result[0] as any).age).toBe(25);
  });

  it('应该正确处理没有表头的数据', async () => {
    const csvContent = '张三,25\n李四,30';
    writeFileSync(testCsvFile, csvContent);

    const result = await loadCsv({ path: testCsvFile, columns: false });

    expect(result.length).toBe(2);
    expect(result[0]).toHaveLength(2);
  });

  it('应该抛出错误处理不存在的文件', async () => {
    await expect(loadCsv({ path: './non-existent-file.csv' })).rejects.toThrow();
  });
});

describe('Excel Loader', () => {
  const testExcelFile = resolve(testDataDir, 'test.xlsx');

  it('应该正确加载 Excel 文件', async () => {
    // 使用 xlsx 库创建测试 Excel 文件
    const XLSX = await import('xlsx');
    const data = [
      { name: '张三', age: 25, city: '北京' },
      { name: '李四', age: 30, city: '上海' }
    ];
    const worksheet = XLSX.utils.json_to_sheet(data);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Sheet1');
    XLSX.writeFile(workbook, testExcelFile);

    const result = await loadExcel({ path: testExcelFile });

    expect(Array.isArray(result)).toBe(true);
    expect(result.length).toBe(2);
    expect((result[0] as any).name).toBe('张三');
    expect((result[0] as any).age).toBe(25);
  });

  it('应该正确获取工作表名称列表', async () => {
    const XLSX = await import('xlsx');
    const workbook = XLSX.utils.book_new();
    const worksheet1 = XLSX.utils.aoa_to_sheet([['a', 'b'], [1, 2]]);
    const worksheet2 = XLSX.utils.aoa_to_sheet([['c', 'd'], [3, 4]]);
    XLSX.utils.book_append_sheet(workbook, worksheet1, 'Sheet1');
    XLSX.utils.book_append_sheet(workbook, worksheet2, 'Sheet2');
    XLSX.writeFile(workbook, testExcelFile);

    const sheetNames = await getExcelSheets(testExcelFile);

    expect(sheetNames).toContain('Sheet1');
    expect(sheetNames).toContain('Sheet2');
  });

  it('应该抛出错误处理不存在的文件', async () => {
    await expect(loadExcel({ path: './non-existent-file.xlsx' })).rejects.toThrow();
  });
});

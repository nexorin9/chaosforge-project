/**
 * Excel 数据加载器
 */

import { readFile } from 'fs/promises';
import { resolve } from 'path';
import * as XLSX from 'xlsx';

export interface ExcelLoaderOptions {
  path: string;
  sheetIndex?: number;
  sheetName?: string;
}

/**
 * 加载 Excel 文件
 */
export async function loadExcel(options: ExcelLoaderOptions): Promise<unknown[]> {
  const { path, sheetIndex = 0 } = options;
  const absolutePath = resolve(path);

  try {
    const buffer = await readFile(absolutePath);
    const workbook = XLSX.read(buffer, { type: 'buffer' });

    const sheetNames = workbook.SheetNames;
    if (sheetNames.length === 0) {
      throw new Error('Excel 文件中没有工作表');
    }

    const sheet = workbook.Sheets[sheetNames[sheetIndex]];
    const data = XLSX.utils.sheet_to_json(sheet, { defval: null });

    return data;
  } catch (error) {
    throw new Error(`加载 Excel 文件失败: ${(error as Error).message}`);
  }
}

/**
 * 获取 Excel 文件的工作表名称列表
 */
export async function getExcelSheets(path: string): Promise<string[]> {
  const absolutePath = resolve(path);
  const buffer = await readFile(absolutePath);
  const workbook = XLSX.read(buffer, { type: 'buffer' });
  return workbook.SheetNames;
}
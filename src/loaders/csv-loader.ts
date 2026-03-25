/**
 * CSV 数据加载器
 */

import { readFile } from 'fs/promises';
import { resolve } from 'path';
import { parse } from 'csv-parse';

export interface CsvLoaderOptions {
  path: string;
  encoding?: BufferEncoding;
  delimiter?: string;
  columns?: boolean | string[];
  skip_empty_lines?: boolean;
}

/**
 * 加载 CSV 文件
 */
export async function loadCsv(options: CsvLoaderOptions): Promise<unknown[]> {
  const {
    path,
    encoding = 'utf-8',
    delimiter = ',',
    columns = true,
    skip_empty_lines = true
  } = options;

  const absolutePath = resolve(path);

  try {
    const content = await readFile(absolutePath, encoding);

    return new Promise((resolve, reject) => {
      const records: unknown[] = [];

      const parser = parse(content, {
        delimiter,
        columns,
        skip_empty_lines,
        relax_column_count: true,
        cast: true
      });

      parser.on('readable', () => {
        let record: unknown;
        while ((record = parser.read()) !== null) {
          records.push(record);
        }
      });

      parser.on('error', (err) => {
        reject(new Error(`CSV 解析失败: ${err.message}`));
      });

      parser.on('end', () => {
        resolve(records);
      });

      parser.write(content);
      parser.end();
    });
  } catch (error) {
    throw new Error(`加载 CSV 文件失败: ${(error as Error).message}`);
  }
}
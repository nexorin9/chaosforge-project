/**
 * JSON 数据加载器
 */

import { readFile } from 'fs/promises';
import { resolve } from 'path';

export interface JsonLoaderOptions {
  path: string;
  encoding?: BufferEncoding;
}

/**
 * 加载 JSON 文件
 */
export async function loadJson(options: JsonLoaderOptions): Promise<unknown> {
  const { path, encoding = 'utf-8' } = options;
  const absolutePath = resolve(path);

  try {
    const content = await readFile(absolutePath, encoding);
    const data = JSON.parse(content);
    return data;
  } catch (error) {
    if (error instanceof SyntaxError) {
      throw new Error(`JSON 解析失败: ${error.message}`);
    }
    throw new Error(`加载 JSON 文件失败: ${(error as Error).message}`);
  }
}
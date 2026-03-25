/**
 * 数据加载 API 路由
 */

import { Router, Request, Response } from 'express';
import { loadData, DataSource } from '../../index.js';
import { createLogger } from '../../logger.js';

const router = Router();
const logger = createLogger('API/DATA');

/**
 * POST /api/data/load
 * 加载数据源
 */
router.post('/load', async (req: Request, res: Response): Promise<void> => {
  try {
    const { type, path, options } = req.body as DataSource;

    if (!type || !path) {
      res.status(400).json({
        success: false,
        errors: [{ field: 'body', message: 'type 和 path 为必填字段' }]
      });
      return;
    }

    if (!['json', 'csv', 'excel'].includes(type)) {
      res.status(400).json({
        success: false,
        errors: [{ field: 'type', message: 'type 必须是 json、csv 或 excel 之一' }]
      });
      return;
    }

    const result = await loadData({ type, path, options });

    if (result.success) {
      res.json({
        success: true,
        data: result.data,
        metadata: result.metadata,
        warnings: result.warnings
      });
    } else {
      res.status(400).json({
        success: false,
        errors: result.errors?.map(e => ({ field: 'data', message: e }))
      });
    }
  } catch (error) {
    logger.error(`数据加载失败: ${(error as Error).message}`, 'load');
    res.status(500).json({
      success: false,
      errors: [{ field: 'server', message: (error as Error).message }]
    });
  }
});

/**
 * POST /api/data/validate
 * 验证数据
 */
router.post('/validate', async (req: Request, res: Response): Promise<void> => {
  try {
    const { data, rules } = req.body;

    if (!data || !Array.isArray(data)) {
      res.status(400).json({
        success: false,
        errors: [{ field: 'data', message: 'data 必须是数组' }]
      });
      return;
    }

    if (!rules || !Array.isArray(rules)) {
      res.status(400).json({
        success: false,
        errors: [{ field: 'rules', message: 'rules 必须是数组' }]
      });
      return;
    }

    const { validateData } = await import('../../validation.js');
    const result = validateData(data, rules);

    res.json({
      success: true,
      validRecords: result.validRecords,
      invalidRecords: result.invalidRecords,
      summary: {
        total: data.length,
        valid: result.validRecords.length,
        invalid: result.invalidRecords.length
      }
    });
  } catch (error) {
    logger.error(`数据验证失败: ${(error as Error).message}`, 'validate');
    res.status(500).json({
      success: false,
      errors: [{ field: 'server', message: (error as Error).message }]
    });
  }
});

/**
 * POST /api/data/preprocess
 * 预处理数据
 */
router.post('/preprocess', async (req: Request, res: Response): Promise<void> => {
  try {
    const { data, options } = req.body;

    if (!data || !Array.isArray(data)) {
      res.status(400).json({
        success: false,
        errors: [{ field: 'data', message: 'data 必须是数组' }]
      });
      return;
    }

    const { preprocessData } = await import('../../validation.js');
    const result = preprocessData(data, options);

    res.json({
      success: true,
      data: result,
      summary: {
        processed: result.length
      }
    });
  } catch (error) {
    logger.error(`数据预处理失败: ${(error as Error).message}`, 'preprocess');
    res.status(500).json({
      success: false,
      errors: [{ field: 'server', message: (error as Error).message }]
    });
  }
});

export default router;
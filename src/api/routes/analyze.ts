/**
 * 分析 API 路由
 */

import { Router, Request, Response } from 'express';
import { analyze, loadData, DataSource, AnalysisResult } from '../../index.js';
import type { AnalysisOptions, AnalyzerConfig } from '../../engine/types.js';
import { createLogger } from '../../logger.js';

const router = Router();
const logger = createLogger('API/ANALYZE');

/**
 * POST /api/analyze
 * 分析数据
 */
router.post('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const { data, options, config } = req.body;

    if (!data) {
      res.status(400).json({
        success: false,
        errors: [{ field: 'data', message: 'data 为必填字段' }]
      });
      return;
    }

    const result: AnalysisResult = await analyze(data, options as AnalysisOptions, config as AnalyzerConfig);

    if (result.success) {
      res.json({
        success: true,
        data: result.data,
        groups: result.groups,
        statistics: result.statistics,
        summary: result.summary,
        warnings: result.warnings
      });
    } else {
      res.status(400).json({
        success: false,
        errors: result.errors?.map(e => ({ field: 'analyze', message: e }))
      });
    }
  } catch (error) {
    logger.error(`数据分析失败: ${(error as Error).message}`, 'analyze');
    res.status(500).json({
      success: false,
      errors: [{ field: 'server', message: (error as Error).message }]
    });
  }
});

/**
 * POST /api/analyze/file
 * 从文件加载并分析数据
 */
router.post('/file', async (req: Request, res: Response): Promise<void> => {
  try {
    const { source, options, config } = req.body;

    if (!source) {
      res.status(400).json({
        success: false,
        errors: [{ field: 'source', message: 'source 为必填字段' }]
      });
      return;
    }

    const dataSource = source as DataSource;
    if (!dataSource.type || !dataSource.path) {
      res.status(400).json({
        success: false,
        errors: [{ field: 'source', message: 'source.type 和 source.path 为必填字段' }]
      });
      return;
    }

    // 加载数据
    const loadResult = await loadData(dataSource);
    if (!loadResult.success || !loadResult.data) {
      res.status(400).json({
        success: false,
        errors: loadResult.errors?.map(e => ({ field: 'load', message: e }))
      });
      return;
    }

    // 分析数据
    const result = await analyze(loadResult.data, options as AnalysisOptions, config as AnalyzerConfig);

    if (result.success) {
      res.json({
        success: true,
        data: result.data,
        groups: result.groups,
        statistics: result.statistics,
        summary: result.summary,
        metadata: loadResult.metadata,
        warnings: [...(loadResult.warnings || []), ...(result.warnings || [])]
      });
    } else {
      res.status(400).json({
        success: false,
        errors: result.errors?.map(e => ({ field: 'analyze', message: e }))
      });
    }
  } catch (error) {
    logger.error(`文件分析失败: ${(error as Error).message}`, 'analyzeFile');
    res.status(500).json({
      success: false,
      errors: [{ field: 'server', message: (error as Error).message }]
    });
  }
});

/**
 * POST /api/analyze/filter
 * 快速过滤
 */
router.post('/filter', async (req: Request, res: Response): Promise<void> => {
  try {
    const { data, filters } = req.body;

    if (!data) {
      res.status(400).json({
        success: false,
        errors: [{ field: 'data', message: 'data 为必填字段' }]
      });
      return;
    }

    if (!filters || !Array.isArray(filters)) {
      res.status(400).json({
        success: false,
        errors: [{ field: 'filters', message: 'filters 必须是数组' }]
      });
      return;
    }

    const { createAnalyzer } = await import('../../engine/analyzer.js');
    const analyzer = createAnalyzer(data);
    const filtered = analyzer.quickFilter(filters);

    res.json({
      success: true,
      data: filtered,
      summary: {
        total: Array.isArray(data) ? data.length : 1,
        filtered: filtered.length
      }
    });
  } catch (error) {
    logger.error(`数据过滤失败: ${(error as Error).message}`, 'filter');
    res.status(500).json({
      success: false,
      errors: [{ field: 'server', message: (error as Error).message }]
    });
  }
});

/**
 * POST /api/analyze/stats
 * 快速统计
 */
router.post('/stats', async (req: Request, res: Response): Promise<void> => {
  try {
    const { data, field } = req.body;

    if (!data) {
      res.status(400).json({
        success: false,
        errors: [{ field: 'data', message: 'data 为必填字段' }]
      });
      return;
    }

    if (!field || typeof field !== 'string') {
      res.status(400).json({
        success: false,
        errors: [{ field: 'field', message: 'field 为必填字段且必须是字符串' }]
      });
      return;
    }

    const { createAnalyzer } = await import('../../engine/analyzer.js');
    const analyzer = createAnalyzer(data);
    const stats = analyzer.quickStats(field);

    res.json({
      success: true,
      statistics: stats,
      field
    });
  } catch (error) {
    logger.error(`统计计算失败: ${(error as Error).message}`, 'stats');
    res.status(500).json({
      success: false,
      errors: [{ field: 'server', message: (error as Error).message }]
    });
  }
});

/**
 * POST /api/analyze/group
 * 快速分组聚合
 */
router.post('/group', async (req: Request, res: Response): Promise<void> => {
  try {
    const { data, groupField, aggField, aggFunc } = req.body;

    if (!data) {
      res.status(400).json({
        success: false,
        errors: [{ field: 'data', message: 'data 为必填字段' }]
      });
      return;
    }

    if (!groupField || typeof groupField !== 'string') {
      res.status(400).json({
        success: false,
        errors: [{ field: 'groupField', message: 'groupField 为必填字段且必须是字符串' }]
      });
      return;
    }

    if (!aggField || typeof aggField !== 'string') {
      res.status(400).json({
        success: false,
        errors: [{ field: 'aggField', message: 'aggField 为必填字段且必须是字符串' }]
      });
      return;
    }

    const validAggFuncs = ['count', 'sum', 'avg', 'min', 'max', 'distinct'];
    if (!aggFunc || !validAggFuncs.includes(aggFunc)) {
      res.status(400).json({
        success: false,
        errors: [{ field: 'aggFunc', message: `aggFunc 必须是 ${validAggFuncs.join(', ')} 之一` }]
      });
      return;
    }

    const { createAnalyzer } = await import('../../engine/analyzer.js');
    const analyzer = createAnalyzer(data);
    const groups = analyzer.quickGroup(groupField, aggField, aggFunc);

    res.json({
      success: true,
      groups,
      summary: {
        groupCount: groups.length
      }
    });
  } catch (error) {
    logger.error(`分组聚合失败: ${(error as Error).message}`, 'group');
    res.status(500).json({
      success: false,
      errors: [{ field: 'server', message: (error as Error).message }]
    });
  }
});

export default router;
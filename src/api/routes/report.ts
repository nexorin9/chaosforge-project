/**
 * 报告生成 API 路由
 */

import { Router, Request, Response } from 'express';
import { generateReport, AnalysisResult } from '../../index.js';
import { createLogger } from '../../logger.js';

const router = Router();
const logger = createLogger('API/REPORT');

/**
 * POST /api/report
 * 生成报告
 */
router.post('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const { result, format } = req.body;

    if (!result) {
      res.status(400).json({
        success: false,
        errors: [{ field: 'result', message: 'result 为必填字段' }]
      });
      return;
    }

    const validFormats = ['text', 'json', 'csv', 'html', 'markdown'];
    const reportFormat = format || 'text';

    if (!validFormats.includes(reportFormat)) {
      res.status(400).json({
        success: false,
        errors: [{ field: 'format', message: `format 必须是 ${validFormats.join(', ')} 之一` }]
      });
      return;
    }

    const report = await generateReport(result as AnalysisResult, reportFormat as 'text' | 'json' | 'csv' | 'html' | 'markdown');

    res.json({
      success: true,
      report,
      format: reportFormat
    });
  } catch (error) {
    logger.error(`报告生成失败: ${(error as Error).message}`, 'report');
    res.status(500).json({
      success: false,
      errors: [{ field: 'server', message: (error as Error).message }]
    });
  }
});

/**
 * POST /api/report/text
 * 生成纯文本报告
 */
router.post('/text', async (req: Request, res: Response): Promise<void> => {
  try {
    const { result } = req.body;

    if (!result) {
      res.status(400).json({
        success: false,
        errors: [{ field: 'result', message: 'result 为必填字段' }]
      });
      return;
    }

    const report = await generateReport(result as AnalysisResult, 'text');

    res.json({
      success: true,
      report,
      format: 'text'
    });
  } catch (error) {
    logger.error(`报告生成失败: ${(error as Error).message}`, 'report');
    res.status(500).json({
      success: false,
      errors: [{ field: 'server', message: (error as Error).message }]
    });
  }
});

/**
 * POST /api/report/json
 * 生成 JSON 报告
 */
router.post('/json', async (req: Request, res: Response): Promise<void> => {
  try {
    const { result } = req.body;

    if (!result) {
      res.status(400).json({
        success: false,
        errors: [{ field: 'result', message: 'result 为必填字段' }]
      });
      return;
    }

    const report = await generateReport(result as AnalysisResult, 'json');

    res.json({
      success: true,
      report: JSON.parse(report),
      format: 'json'
    });
  } catch (error) {
    logger.error(`报告生成失败: ${(error as Error).message}`, 'report');
    res.status(500).json({
      success: false,
      errors: [{ field: 'server', message: (error as Error).message }]
    });
  }
});

/**
 * POST /api/report/html
 * 生成 HTML 报告
 */
router.post('/html', async (req: Request, res: Response): Promise<void> => {
  try {
    const { result, title } = req.body;

    if (!result) {
      res.status(400).json({
        success: false,
        errors: [{ field: 'result', message: 'result 为必填字段' }]
      });
      return;
    }

    const report = await generateReport(result as AnalysisResult, 'html');

    res.json({
      success: true,
      report,
      format: 'html',
      title: title || '分析报告'
    });
  } catch (error) {
    logger.error(`报告生成失败: ${(error as Error).message}`, 'report');
    res.status(500).json({
      success: false,
      errors: [{ field: 'server', message: (error as Error).message }]
    });
  }
});

/**
 * POST /api/report/markdown
 * 生成 Markdown 报告
 */
router.post('/markdown', async (req: Request, res: Response): Promise<void> => {
  try {
    const { result } = req.body;

    if (!result) {
      res.status(400).json({
        success: false,
        errors: [{ field: 'result', message: 'result 为必填字段' }]
      });
      return;
    }

    const report = await generateReport(result as AnalysisResult, 'markdown');

    res.json({
      success: true,
      report,
      format: 'markdown'
    });
  } catch (error) {
    logger.error(`报告生成失败: ${(error as Error).message}`, 'report');
    res.status(500).json({
      success: false,
      errors: [{ field: 'server', message: (error as Error).message }]
    });
  }
});

/**
 * POST /api/report/stream
 * 流式生成报告（适合大数据量）
 */
router.post('/stream', async (req: Request, res: Response): Promise<void> => {
  try {
    const { result, format } = req.body;

    if (!result) {
      res.status(400).json({
        success: false,
        errors: [{ field: 'result', message: 'result 为必填字段' }]
      });
      return;
    }

    const validFormats = ['text', 'json', 'csv', 'html', 'markdown'];
    const reportFormat = format || 'text';

    if (!validFormats.includes(reportFormat)) {
      res.status(400).json({
        success: false,
        errors: [{ field: 'format', message: `format 必须是 ${validFormats.join(', ')} 之一` }]
      });
      return;
    }

    const report = await generateReport(result as AnalysisResult, reportFormat as 'text' | 'json' | 'csv' | 'html' | 'markdown');

    // 设置流式响应头
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Transfer-Encoding', 'chunked');

    // 分块发送报告
    const chunkSize = 1024;
    for (let i = 0; i < report.length; i += chunkSize) {
      res.write(report.slice(i, i + chunkSize));
    }
    res.end();
  } catch (error) {
    logger.error(`流式报告生成失败: ${(error as Error).message}`, 'reportStream');
    res.status(500).json({
      success: false,
      errors: [{ field: 'server', message: (error as Error).message }]
    });
  }
});

export default router;
/**
 * ChaosForge API Server
 * 医院业务与医疗信息化工具集 - REST API
 */

import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import dataRoutes from './routes/data.js';
import analyzeRoutes from './routes/analyze.js';
import reportRoutes from './routes/report.js';
import { configureLogger, createLogger, LogLevel, setDebugMode } from '../logger.js';

// 获取 public 目录路径
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const PUBLIC_DIR = join(__dirname, '../../public');

// 创建 API 专用日志记录器
const logger = createLogger('API');

// 从环境变量读取配置
const API_LOG_LEVEL = process.env.API_LOG_LEVEL || 'info';
const API_DEBUG = process.env.API_DEBUG === 'true';

// 配置日志系统
if (API_DEBUG) {
  setDebugMode(true);
} else {
  const levelMap: Record<string, LogLevel> = {
    debug: LogLevel.DEBUG,
    info: LogLevel.INFO,
    warn: LogLevel.WARN,
    error: LogLevel.ERROR
  };
  configureLogger({ level: levelMap[API_LOG_LEVEL] || LogLevel.INFO });
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  errors?: { field: string; message: string }[];
  warnings?: string[];
  metadata?: Record<string, unknown>;
}

export interface ApiError {
  success: false;
  errors: { field: string; message: string }[];
}

/**
 * 创建 API 应用
 */
export function createApp(): express.Application {
  const app = express();

  // 中间件
  app.use(cors());
  app.use(express.json({ limit: '50mb' }));
  app.use(express.urlencoded({ extended: true, limit: '50mb' }));

  // 静态文件服务（Web 界面）
  app.use(express.static(PUBLIC_DIR));

  // 请求日志中间件
  app.use((req: Request, _res: Response, next: NextFunction) => {
    logger.info(`${req.method} ${req.path}`, 'HTTP');
    next();
  });

  // 健康检查
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      success: true,
      status: 'healthy',
      timestamp: new Date().toISOString(),
      version: '1.0.0'
    });
  });

  // API 信息
  app.get('/api', (_req: Request, res: Response) => {
    res.json({
      success: true,
      name: 'ChaosForge API',
      version: '1.0.0',
      description: '医院业务与医疗信息化工具集',
      endpoints: {
        health: 'GET /api/health',
        data: {
          load: 'POST /api/data/load',
          validate: 'POST /api/data/validate',
          preprocess: 'POST /api/data/preprocess'
        },
        analyze: {
          analyze: 'POST /api/analyze',
          analyzeFile: 'POST /api/analyze/file',
          filter: 'POST /api/analyze/filter',
          stats: 'POST /api/analyze/stats',
          group: 'POST /api/analyze/group'
        },
        report: {
          generate: 'POST /api/report',
          text: 'POST /api/report/text',
          json: 'POST /api/report/json',
          html: 'POST /api/report/html',
          markdown: 'POST /api/report/markdown',
          stream: 'POST /api/report/stream'
        }
      }
    });
  });

  // 注册路由
  app.use('/api/data', dataRoutes);
  app.use('/api/analyze', analyzeRoutes);
  app.use('/api/report', reportRoutes);

  // SPA 回退：非 API 路由返回 index.html
  app.use((req: Request, res: Response) => {
    if (!req.path.startsWith('/api')) {
      res.sendFile(join(PUBLIC_DIR, 'index.html'));
    } else {
      res.status(404).json({
        success: false,
        errors: [{ field: 'path', message: 'API 路由不存在' }]
      });
    }
  });

  // 错误处理中间件
  app.use((err: Error, _req: Request, res: Response) => {
    logger.error(`API 错误: ${err.message}`, 'ERROR', err.stack);
    res.status(500).json({
      success: false,
      errors: [{ field: 'server', message: err.message || '服务器内部错误' }]
    });
  });

  return app;
}

/**
 * 启动 API 服务器
 */
export async function startServer(port: number = 3000, host: string = '0.0.0.0'): Promise<void> {
  const app = createApp();

  return new Promise((resolve) => {
    app.listen(port, host, () => {
      logger.info(`ChaosForge API Server 运行于 http://${host}:${port}`, 'SERVER');
      logger.info(`API 文档: http://${host}:${port}/api`, 'SERVER');
      resolve();
    });
  });
}

// 如果直接运行此文件，启动服务器
const isMainModule = import.meta.url === `file://${process.argv[1]}`;
if (isMainModule) {
  const port = parseInt(process.env.PORT || '3000', 10);
  const host = process.env.HOST || '0.0.0.0';
  startServer(port, host);
}

export default createApp;
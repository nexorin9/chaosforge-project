/**
 * ChaosForge Logger
 * 日志系统 - 支持多级别日志、文件输出、调试模式
 */

import { appendFileSync, existsSync, mkdirSync } from 'fs';
import { join } from 'path';

// 日志级别枚举
export enum LogLevel {
  DEBUG = 0,
  INFO = 1,
  WARN = 2,
  ERROR = 3
}

// 日志级别名称映射
const LOG_LEVEL_NAMES: Record<LogLevel, string> = {
  [LogLevel.DEBUG]: 'DEBUG',
  [LogLevel.INFO]: 'INFO',
  [LogLevel.WARN]: 'WARN',
  [LogLevel.ERROR]: 'ERROR'
};

// 日志级别颜色（ANSI escape codes）
const LOG_COLORS: Record<LogLevel, string> = {
  [LogLevel.DEBUG]: '\x1b[36m',    // 青色
  [LogLevel.INFO]: '\x1b[32m',     // 绿色
  [LogLevel.WARN]: '\x1b[33m',     // 黄色
  [LogLevel.ERROR]: '\x1b[31m'    // 红色
};

const RESET_COLOR = '\x1b[0m';

// 日志配置接口
export interface LoggerConfig {
  /** 最小日志级别 */
  level?: LogLevel;
  /** 是否输出到控制台 */
  console?: boolean;
  /** 是否输出到文件 */
  file?: boolean;
  /** 日志文件目录 */
  logDir?: string;
  /** 日志文件名前缀 */
  logPrefix?: string;
  /** 是否添加时间戳 */
  timestamp?: boolean;
  /** 是否打印日志来源信息 */
  showSource?: boolean;
  /** 是否使用颜色 */
  color?: boolean;
}

// 默认配置
const DEFAULT_CONFIG: Required<LoggerConfig> = {
  level: LogLevel.INFO,
  console: true,
  file: false,
  logDir: 'logs',
  logPrefix: 'chaosforge',
  timestamp: true,
  showSource: true,
  color: true
};

// 全局日志配置
let globalConfig: Required<LoggerConfig> = { ...DEFAULT_CONFIG };

// 当前调试模式
let debugMode = false;

/**
 * 配置日志系统
 */
export function configureLogger(config: LoggerConfig): void {
  globalConfig = { ...DEFAULT_CONFIG, ...config };

  // 如果启用文件输出，确保目录存在
  if (globalConfig.file) {
    const logPath = join(process.cwd(), globalConfig.logDir);
    if (!existsSync(logPath)) {
      mkdirSync(logPath, { recursive: true });
    }
  }
}

/**
 * 设置调试模式
 */
export function setDebugMode(enabled: boolean): void {
  debugMode = enabled;
  if (enabled) {
    globalConfig.level = LogLevel.DEBUG;
  }
}

/**
 * 获取当前调试模式状态
 */
export function isDebugMode(): boolean {
  return debugMode;
}

/**
 * 获取当前日志级别
 */
export function getLogLevel(): LogLevel {
  return globalConfig.level;
}

/**
 * 设置日志级别
 */
export function setLogLevel(level: LogLevel): void {
  globalConfig.level = level;
}

/**
 * 格式化日志消息
 */
function formatMessage(
  level: LogLevel,
  message: string,
  source?: string
): string {
  // 预分配数组大小以减少数组动态扩容
  const parts: string[] = new Array(globalConfig.timestamp ? 4 : 3);

  let idx = 0;

  // 时间戳
  if (globalConfig.timestamp) {
    parts[idx++] = `[${new Date().toISOString()}]`;
  }

  // 日志级别
  if (globalConfig.color) {
    parts[idx++] = `${LOG_COLORS[level]}${LOG_LEVEL_NAMES[level]}${RESET_COLOR}`;
  } else {
    parts[idx++] = LOG_LEVEL_NAMES[level];
  }

  // 来源信息
  if (globalConfig.showSource && source) {
    parts[idx++] = `[${source}]`;
  }

  // 消息
  parts[idx] = message;

  return parts.join(' ');
}

/**
 * 写入日志到文件
 */
function writeToFile(formattedMessage: string): void {
  if (!globalConfig.file) return;

  try {
    const logPath = join(process.cwd(), globalConfig.logDir);
    if (!existsSync(logPath)) {
      mkdirSync(logPath, { recursive: true });
    }

    const date = new Date().toISOString().split('T')[0];
    const logFile = join(logPath, `${globalConfig.logPrefix}-${date}.log`);

    appendFileSync(logFile, formattedMessage + '\n');
  } catch (error) {
    // 静默处理文件写入错误，避免日志系统本身出错导致应用崩溃
    console.error('日志文件写入失败:', error);
  }
}

/**
 * 打印日志（内部方法）
 */
function log(
  level: LogLevel,
  message: string,
  source?: string,
  ...args: unknown[]
): void {
  // 检查日志级别
  if (level < globalConfig.level) return;

  // 格式化消息
  const formattedMessage = formatMessage(level, message, source);

  // 格式化额外参数
  const extraInfo = args.length > 0
    ? ' ' + args.map(arg => {
        if (arg instanceof Error) {
          return `${arg.message}\n${arg.stack}`;
        }
        return typeof arg === 'object' ? JSON.stringify(arg) : String(arg);
      }).join(' ')
    : '';

  const fullMessage = formattedMessage + extraInfo;

  // 输出到控制台
  if (globalConfig.console) {
    if (level === LogLevel.ERROR) {
      console.error(fullMessage);
    } else if (level === LogLevel.WARN) {
      console.warn(fullMessage);
    } else {
      console.log(fullMessage);
    }
  }

  // 输出到文件
  writeToFile(formattedMessage + extraInfo);
}

/**
 * Debug 级别日志
 */
export function debug(message: string, source?: string, ...args: unknown[]): void {
  log(LogLevel.DEBUG, message, source, ...args);
}

/**
 * Info 级别日志
 */
export function info(message: string, source?: string, ...args: unknown[]): void {
  log(LogLevel.INFO, message, source, ...args);
}

/**
 * Warn 级别日志
 */
export function warn(message: string, source?: string, ...args: unknown[]): void {
  log(LogLevel.WARN, message, source, ...args);
}

/**
 * Error 级别日志
 */
export function error(message: string, source?: string, ...args: unknown[]): void {
  log(LogLevel.ERROR, message, source, ...args);
}

/**
 * 创建带来源的日志记录器
 */
export function createLogger(source: string) {
  return {
    debug: (message: string, ...args: unknown[]) => debug(message, source, ...args),
    info: (message: string, ...args: unknown[]) => info(message, source, ...args),
    warn: (message: string, ...args: unknown[]) => warn(message, source, ...args),
    error: (message: string, ...args: unknown[]) => error(message, source, ...args)
  };
}

/**
 * 记录函数调用（调试用）
 */
export function traceCall(
  functionName: string,
  source: string,
  args?: Record<string, unknown>
): void {
  if (globalConfig.level <= LogLevel.DEBUG) {
    const argsStr = args ? `, args: ${JSON.stringify(args)}` : '';
    debug(`→ ${functionName}() called${argsStr}`, source);
  }
}

/**
 * 记录函数返回（调试用）
 */
export function traceReturn(
  functionName: string,
  source: string,
  result?: unknown
): void {
  if (globalConfig.level <= LogLevel.DEBUG) {
    const resultStr = result !== undefined ? `, result: ${JSON.stringify(result)}` : '';
    debug(`← ${functionName}() returned${resultStr}`, source);
  }
}

/**
 * 记录异步函数调用（调试用）
 */
export async function traceAsync<T>(
  functionName: string,
  source: string,
  fn: () => Promise<T>,
  args?: Record<string, unknown>
): Promise<T> {
  traceCall(functionName, source, args);
  try {
    const result = await fn();
    traceReturn(functionName, source, result);
    return result;
  } catch (err) {
    debug(`✗ ${functionName}() threw: ${(err as Error).message}`, source);
    throw err;
  }
}

/**
 * 全局错误处理器设置
 */
export function setupGlobalErrorHandlers(): void {
  // 未捕获的异常
  process.on('uncaughtException', (err: Error) => {
    error(`未捕获的异常: ${err.message}`, 'PROCESS', err.stack);
    // 给一点时间让日志写入
    setTimeout(() => {
      process.exit(1);
    }, 100);
  });

  // 未处理的 Promise 拒绝
  process.on('unhandledRejection', (reason: unknown) => {
    const message = reason instanceof Error ? reason.message : String(reason);
    const stack = reason instanceof Error ? reason.stack : undefined;
    error(`未处理的 Promise 拒绝: ${message}`, 'PROCESS', stack);
  });

  // 进程结束
  process.on('exit', (code: number) => {
    debug(`进程退出，退出码: ${code}`, 'PROCESS');
  });

  // 进程警告
  process.on('warning', (warning: Error) => {
    warn(`进程警告: ${warning.message}`, 'PROCESS');
  });
}

// 初始化全局错误处理器
setupGlobalErrorHandlers();

export default {
  configureLogger,
  setDebugMode,
  isDebugMode,
  getLogLevel,
  setLogLevel,
  debug,
  info,
  warn,
  error,
  createLogger,
  traceCall,
  traceReturn,
  traceAsync,
  setupGlobalErrorHandlers,
  LogLevel
};
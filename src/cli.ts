#!/usr/bin/env node

/**
 * ChaosForge CLI
 * 命令行入口 - 医院业务与医疗信息化工具集
 */

import { Command, Option } from 'commander';
import chalk from 'chalk';
import ora, { Ora } from 'ora';
import { loadData, analyze, generateReport, quickStats, quickGroup, type DataSource } from './index.js';
import type { AnalysisOptions } from './engine/types.js';
import { setDebugMode, createLogger, LogLevel, setLogLevel } from './logger.js';

// 创建 CLI 专用日志记录器
const logger = createLogger('CLI');

const program = new Command();

// 全局选项
program
  .name('chaosforge')
  .description('ChaosForge - 医院业务与医疗信息化工具集')
  .version('1.0.0')
  .addOption(new Option('-o, --output <format>', '输出格式').choices(['text', 'json', 'csv', 'html', 'markdown']).default('text'))
  .addOption(new Option('-v, --verbose', '显示详细输出（调试模式）').default(false))
  .addOption(new Option('--no-color', '禁用颜色输出').default(false))
  .addOption(new Option('--log-level <level>', '日志级别').choices(['debug', 'info', 'warn', 'error']).default('info'))
  .hook('preAction', (thisCommand) => {
    const opts = thisCommand.opts();
    // 配置日志系统
    if (opts.verbose) {
      setDebugMode(true);
    } else if (opts.logLevel) {
      const levelMap: Record<string, LogLevel> = {
        debug: LogLevel.DEBUG,
        info: LogLevel.INFO,
        warn: LogLevel.WARN,
        error: LogLevel.ERROR
      };
      setLogLevel(levelMap[opts.logLevel]);
    }
    logger.info('ChaosForge CLI 启动', 'CLI');
  });

// 通用加载函数
async function loadDataSource(
  type: 'json' | 'csv' | 'excel',
  path: string,
  options?: {
    csvDelimiter?: string;
    excelSheet?: string;
    verbose?: boolean;
  }
): Promise<{ data: unknown; spinner: Ora }> {
  const spinner = ora({ text: '正在加载数据...', spinner: 'dots' }).start();

  try {
    const dataSource: DataSource = {
      type,
      path,
      options: {}
    };

    if (type === 'csv' && options?.csvDelimiter) {
      dataSource.options = {
        csv: { delimiter: options.csvDelimiter }
      };
    }

    if (type === 'excel' && options?.excelSheet) {
      dataSource.options = {
        excel: { sheetName: options.excelSheet }
      };
    }

    const result = await loadData(dataSource);

    if (!result.success || !result.data) {
      spinner.fail(chalk.red('数据加载失败'));
      throw new Error(result.errors?.join(', ') || '未知错误');
    }

    spinner.succeed(chalk.green(`数据加载成功: ${result.metadata?.recordCount || 0} 条记录`));

    if (options?.verbose && result.warnings) {
      result.warnings.forEach(w => console.log(chalk.yellow(`  警告: ${w}`)));
    }

    return { data: result.data, spinner };
  } catch (error) {
    spinner.fail(chalk.red('数据加载失败'));
    throw error;
  }
}

// load 命令 - 加载数据
const loadCmd = program
  .command('load')
  .description('加载数据文件并显示基本信息');

loadCmd
  .command('json <path>', { isDefault: false })
  .description('加载 JSON 文件')
  .option('-v, --verbose', '显示详细信息')
  .action(async (path: string, options: { verbose?: boolean }) => {
    const spinner = ora({ text: '正在加载 JSON 文件...', spinner: 'dots' }).start();
    try {
      const result = await loadData({ type: 'json', path });

      if (!result.success) {
        spinner.fail(chalk.red('加载失败'));
        console.error(chalk.red(result.errors?.join(', ')));
        process.exit(1);
      }

      spinner.succeed(chalk.green('JSON 文件加载成功'));

      console.log(chalk.bold('\n文件信息:'));
      console.log(`  路径: ${path}`);
      console.log(`  记录数: ${result.metadata?.recordCount || 0}`);
      if (result.metadata?.fields) {
        console.log(`  字段: ${result.metadata.fields.join(', ')}`);
      }

      if (options.verbose) {
        console.log(chalk.bold('\n前 5 条记录:'));
        const records = (result.data as unknown[]).slice(0, 5);
        console.log(JSON.stringify(records, null, 2));
      }
    } catch (error) {
      spinner.fail(chalk.red('加载失败'));
      console.error(chalk.red((error as Error).message));
      process.exit(1);
    }
  });

loadCmd
  .command('csv <path>', { isDefault: false })
  .description('加载 CSV 文件')
  .option('-d, --delimiter <char>', '分隔符', ',')
  .option('-v, --verbose', '显示详细信息')
  .action(async (path: string, options: { delimiter?: string; verbose?: boolean }) => {
    const spinner = ora({ text: '正在加载 CSV 文件...', spinner: 'dots' }).start();
    try {
      const result = await loadData({
        type: 'csv',
        path,
        options: { csv: { delimiter: options.delimiter } }
      });

      if (!result.success) {
        spinner.fail(chalk.red('加载失败'));
        console.error(chalk.red(result.errors?.join(', ')));
        process.exit(1);
      }

      spinner.succeed(chalk.green('CSV 文件加载成功'));

      console.log(chalk.bold('\n文件信息:'));
      console.log(`  路径: ${path}`);
      console.log(`  分隔符: ${options.delimiter || ','}`);
      console.log(`  记录数: ${result.metadata?.recordCount || 0}`);
      if (result.metadata?.fields) {
        console.log(`  字段: ${result.metadata.fields.join(', ')}`);
      }

      if (options.verbose) {
        console.log(chalk.bold('\n前 5 条记录:'));
        const records = (result.data as unknown[]).slice(0, 5);
        console.log(JSON.stringify(records, null, 2));
      }
    } catch (error) {
      spinner.fail(chalk.red('加载失败'));
      console.error(chalk.red((error as Error).message));
      process.exit(1);
    }
  });

loadCmd
  .command('excel <path>', { isDefault: false })
  .description('加载 Excel 文件')
  .option('-s, --sheet <name>', '工作表名称')
  .option('-i, --index <number>', '工作表索引', (val) => parseInt(val, 10))
  .option('-v, --verbose', '显示详细信息')
  .action(async (path: string, options: { sheet?: string; index?: number; verbose?: boolean }) => {
    const spinner = ora({ text: '正在加载 Excel 文件...', spinner: 'dots' }).start();
    try {
      const result = await loadData({
        type: 'excel',
        path,
        options: {
          excel: {
            sheetName: options.sheet,
            sheetIndex: options.index
          }
        }
      });

      if (!result.success) {
        spinner.fail(chalk.red('加载失败'));
        console.error(chalk.red(result.errors?.join(', ')));
        process.exit(1);
      }

      spinner.succeed(chalk.green('Excel 文件加载成功'));

      console.log(chalk.bold('\n文件信息:'));
      console.log(`  路径: ${path}`);
      if (options.sheet) {
        console.log(`  工作表: ${options.sheet}`);
      } else if (options.index !== undefined) {
        console.log(`  工作表索引: ${options.index}`);
      }
      console.log(`  记录数: ${result.metadata?.recordCount || 0}`);
      if (result.metadata?.fields) {
        console.log(`  字段: ${result.metadata.fields.join(', ')}`);
      }

      if (options.verbose) {
        console.log(chalk.bold('\n前 5 条记录:'));
        const records = (result.data as unknown[]).slice(0, 5);
        console.log(JSON.stringify(records, null, 2));
      }
    } catch (error) {
      spinner.fail(chalk.red('加载失败'));
      console.error(chalk.red((error as Error).message));
      process.exit(1);
    }
  });

// stats 命令 - 统计字段
program
  .command('stats')
  .description('计算数据字段的统计信息')
  .requiredOption('-i, --input <path>', '输入文件路径')
  .requiredOption('-t, --type <type>', '数据类型 (json|csv|excel)')
  .requiredOption('-f, --field <field>', '要统计的字段名')
  .option('-d, --delimiter <char>', 'CSV 分隔符', ',')
  .option('--excel-sheet <name>', 'Excel 工作表名称')
  .option('--excel-index <number>', 'Excel 工作表索引', (val) => parseInt(val, 10))
  .action(async (options: {
    input: string;
    type: 'json' | 'csv' | 'excel';
    field: string;
    delimiter?: string;
    'excel-sheet'?: string;
    'excel-index'?: number;
  }) => {
    const { data, spinner } = await loadDataSource(
      options.type,
      options.input,
      {
        csvDelimiter: options.delimiter,
        excelSheet: options['excel-sheet']
      }
    );

    (globalThis as { __data?: unknown }).__data = data;

    try {
      spinner.text = '正在计算统计...';
      const stats = await quickStats(data, options.field);

      spinner.succeed(chalk.green('统计完成'));

      console.log(chalk.bold(`\n字段 "${options.field}" 统计信息:`));
      console.log(JSON.stringify(stats, null, 2));
    } catch (error) {
      spinner.fail(chalk.red('统计失败'));
      console.error(chalk.red((error as Error).message));
      process.exit(1);
    }
  });

// group 命令 - 分组聚合
program
  .command('group')
  .description('对数据进行分组聚合')
  .requiredOption('-i, --input <path>', '输入文件路径')
  .requiredOption('-t, --type <type>', '数据类型 (json|csv|excel)')
  .requiredOption('-g, --group-field <field>', '分组字段')
  .requiredOption('-a, --agg-field <field>', '聚合字段')
  .requiredOption('-f, --agg-func <func>', '聚合函数', (val) => val as 'count' | 'sum' | 'avg' | 'min' | 'max' | 'distinct')
  .option('-d, --delimiter <char>', 'CSV 分隔符', ',')
  .option('--excel-sheet <name>', 'Excel 工作表名称')
  .option('--excel-index <number>', 'Excel 工作表索引', (val) => parseInt(val, 10))
  .option('-o, --output <path>', '结果输出文件路径')
  .action(async (options: {
    input: string;
    type: 'json' | 'csv' | 'excel';
    'group-field': string;
    'agg-field': string;
    'agg-func': 'count' | 'sum' | 'avg' | 'min' | 'max' | 'distinct';
    delimiter?: string;
    'excel-sheet'?: string;
    'excel-index'?: number;
    output?: string;
  }) => {
    const { data, spinner } = await loadDataSource(
      options.type,
      options.input,
      {
        csvDelimiter: options.delimiter,
        excelSheet: options['excel-sheet']
      }
    );

    (globalThis as { __data?: unknown }).__data = data;

    try {
      spinner.text = '正在分组聚合...';
      const groups = await quickGroup(
        data,
        options['group-field'],
        options['agg-field'],
        options['agg-func']
      );

      spinner.succeed(chalk.green('分组聚合完成'));

      console.log(chalk.bold(`\n分组聚合结果 (按 ${options['group-field']}):`));
      const output = JSON.stringify(groups, null, 2);
      console.log(output);

      if (options.output) {
        const fs = await import('fs');
        fs.writeFileSync(options.output, output);
        console.log(chalk.green(`\n结果已保存到: ${options.output}`));
      }
    } catch (error) {
      spinner.fail(chalk.red('分组聚合失败'));
      console.error(chalk.red((error as Error).message));
      process.exit(1);
    }
  });

// analyze 命令 - 分析数据
program
  .command('analyze')
  .description('分析数据源并生成报告')
  .requiredOption('-i, --input <path>', '输入文件路径')
  .requiredOption('-t, --type <type>', '数据类型 (json|csv|excel)')
  .option('-d, --delimiter <char>', 'CSV 分隔符', ',')
  .option('--excel-sheet <name>', 'Excel 工作表名称')
  .option('--excel-index <number>', 'Excel 工作表索引', (val) => parseInt(val, 10))
  .option('-o, --output <path>', '报告输出文件路径')
  .option('-f, --format <format>', '报告格式', 'text')
  .action(async (options: {
    input: string;
    type: 'json' | 'csv' | 'excel';
    delimiter?: string;
    'excel-sheet'?: string;
    'excel-index'?: number;
    output?: string;
    format?: string;
  }) => {
    const { data, spinner } = await loadDataSource(
      options.type,
      options.input,
      {
        csvDelimiter: options.delimiter,
        excelSheet: options['excel-sheet']
      }
    );

    try {
      spinner.text = '正在分析数据...';

      const analysisOptions: AnalysisOptions = {};
      const result = await analyze(data, analysisOptions);

      if (!result.success) {
        spinner.fail(chalk.red('分析失败'));
        console.error(chalk.red(result.errors?.join(', ')));
        process.exit(1);
      }

      const format = (options.format || program.opts().output || 'text') as 'text' | 'json' | 'csv' | 'html' | 'markdown';
      const report = await generateReport(result, format);

      spinner.succeed(chalk.green('分析完成'));

      console.log(chalk.bold('\n分析报告:'));
      console.log(report);

      if (options.output) {
        const fs = await import('fs');
        fs.writeFileSync(options.output, report);
        console.log(chalk.green(`\n报告已保存到: ${options.output}`));
      }
    } catch (error) {
      spinner.fail(chalk.red('分析失败'));
      console.error(chalk.red((error as Error).message));
      process.exit(1);
    }
  });

// report 命令 - 生成报告
program
  .command('report')
  .description('基于分析结果生成报告')
  .requiredOption('-i, --input <path>', '输入文件路径')
  .requiredOption('-t, --type <type>', '数据类型 (json|csv|excel)')
  .requiredOption('-f, --format <format>', '报告格式 (text|json|csv|html|markdown)')
  .option('-d, --delimiter <char>', 'CSV 分隔符', ',')
  .option('--excel-sheet <name>', 'Excel 工作表名称')
  .option('--excel-index <number>', 'Excel 工作表索引', (val) => parseInt(val, 10))
  .option('-o, --output <path>', '报告输出文件路径')
  .action(async (options: {
    input: string;
    type: 'json' | 'csv' | 'excel';
    format: string;
    delimiter?: string;
    'excel-sheet'?: string;
    'excel-index'?: number;
    output?: string;
  }) => {
    const { data, spinner } = await loadDataSource(
      options.type,
      options.input,
      {
        csvDelimiter: options.delimiter,
        excelSheet: options['excel-sheet']
      }
    );

    try {
      spinner.text = '正在生成报告...';

      const result = await analyze(data);
      const format = options.format as 'text' | 'json' | 'csv' | 'html' | 'markdown';
      const report = await generateReport(result, format);

      spinner.succeed(chalk.green('报告生成完成'));

      console.log(chalk.bold(`\n${format.toUpperCase()} 格式报告:`));
      console.log(report);

      if (options.output) {
        const fs = await import('fs');
        fs.writeFileSync(options.output, report);
        console.log(chalk.green(`\n报告已保存到: ${options.output}`));
      }
    } catch (error) {
      spinner.fail(chalk.red('报告生成失败'));
      console.error(chalk.red((error as Error).message));
      process.exit(1);
    }
  });

// 帮助信息增强
program.on('--help', () => {
  console.log(chalk.bold('\n使用示例:'));
  console.log('  ' + chalk.cyan('$ chaosforge load json data/patients.json'));
  console.log('  ' + chalk.cyan('$ chaosforge load csv data/orders.csv --delimiter ";"'));
  console.log('  ' + chalk.cyan('$ chaosforge stats -i data/orders.csv -t csv -f amount'));
  console.log('  ' + chalk.cyan('$ chaosforge group -i data/orders.csv -t csv -g dept -a amount -f sum'));
  console.log('  ' + chalk.cyan('$ chaosforge analyze -i data/orders.csv -t csv -f html -o report.html'));
  console.log('  ' + chalk.cyan('$ chaosforge report -i data/orders.csv -t csv -f markdown'));
  console.log(chalk.bold('\n更多信息:'));
  console.log('  文档: https://github.com/your-repo/chaosforge');
  console.log('  问题: https://github.com/your-repo/chaosforge/issues\n');
});

// 错误处理
process.on('uncaughtException', (error) => {
  logger.error(`未捕获的异常: ${error.message}`, 'PROCESS', error.stack);
  process.exit(1);
});

process.on('unhandledRejection', (reason) => {
  const message = reason instanceof Error ? reason.message : String(reason);
  const stack = reason instanceof Error ? reason.stack : undefined;
  logger.error(`未处理的 Promise 拒绝: ${message}`, 'PROCESS', stack);
  process.exit(1);
});

// 解析命令行参数
program.parse(process.argv);

// 如果没有提供命令，显示帮助
if (!process.argv.slice(2).length) {
  program.outputHelp();
}
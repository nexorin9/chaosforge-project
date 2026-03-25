/**
 * ChaosForge API CLI
 * 启动 API 服务器的命令行接口
 */

import { Command } from 'commander';
import { startServer } from './index.js';

const program = new Command();

program
  .name('chaosforge-api')
  .description('ChaosForge API Server - 医院业务与医疗信息化工具集')
  .version('1.0.0');

program
  .option('-p, --port <port>', 'API 服务器端口', '3000')
  .option('-h, --host <host>', 'API 服务器主机', '0.0.0.0')
  .action(async (options) => {
    const port = parseInt(options.port, 10);
    const host = options.host;

    console.log(`Starting ChaosForge API Server...`);
    console.log(`Port: ${port}`);
    console.log(`Host: ${host}`);

    await startServer(port, host);
  });

program.parse();
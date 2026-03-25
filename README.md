# ChaosForge

ChaosForge 是一个**医院业务与医疗信息化工具集**，提供 CLI、API 和 Web 界面三种交互方式，支持对医院业务数据进行加载、分析、统计和报告生成。

## 核心功能

- **多格式数据加载**：支持 JSON、CSV、Excel 数据源，自动识别字段类型
- **业务分析引擎**：支持过滤、分组、聚合、统计、排序、分页等操作
- **报告生成**：支持 text、JSON、CSV、HTML、Markdown 五种输出格式
- **多种交互方式**：CLI 命令行、REST API、Web 界面

## 技术栈

- **运行时**：Node.js (ES Modules)
- **语言**：TypeScript
- **CLI 框架**：Commander.js
- **API 框架**：Express.js
- **数据处理**：csv-parse、xlsx
- **日志系统**：自定义日志模块（支持文件输出、日志分级）
- **测试框架**：Vitest

## 项目结构

```
chaosforge-project/
├── src/
│   ├── index.ts          # 核心模块入口
│   ├── cli.ts            # CLI 命令行入口
│   ├── logger.ts         # 日志模块
│   ├── validation.ts     # 数据验证
│   ├── loaders/          # 数据加载器
│   │   ├── json-loader.ts
│   │   ├── csv-loader.ts
│   │   └── excel-loader.ts
│   ├── engine/           # 分析引擎
│   │   ├── filter.ts     # 过滤引擎
│   │   ├── statistics.ts # 统计引擎
│   │   ├── group.ts      # 分组引擎
│   │   ├── aggregation.ts # 聚合引擎
│   │   └── analyzer.ts   # 分析器主类
│   ├── report/           # 报告生成器
│   │   └── formatters/   # 多格式输出
│   └── api/              # REST API 服务
│       ├── index.ts      # API 主入口
│       ├── cli.ts        # API 命令行入口
│       ├── middleware/   # 中间件
│       └── routes/       # 路由定义
├── public/               # Web 界面静态资源
├── tests/                # 测试文件
├── data/                 # 示例数据目录
└── templates/            # 报告模板目录
```

## 安装

```bash
# 安装依赖
npm install

# 编译 TypeScript
npm run build
```

## 使用方式

### CLI 命令行

```bash
# 查看帮助
npm run cli -- --help

# 加载 JSON 数据
npm run cli -- load json ./data/sample.json

# 加载 CSV 数据
npm run cli -- load csv ./data/sample.csv --delimiter ","

# 统计分析
npm run cli -- stats ./data/sample.csv --field 金额

# 分组聚合
npm run cli -- group ./data/sample.csv --by 科室 --field 金额 --agg sum

# 生成报告（默认 text 格式）
npm run cli -- report ./data/sample.csv --format text

# 指定输出格式
npm run cli -- report ./data/sample.csv --format html --output report.html
```

### API 服务

```bash
# 启动 API 服务（默认端口 3000）
npm run api

# 自定义端口
npm run api -- --port 8080

# 开发模式（热重载）
npm run api:dev
```

#### API 端点

| 端点 | 方法 | 描述 |
|------|------|------|
| `/api/health` | GET | 健康检查 |
| `/api/data/load` | POST | 加载数据文件 |
| `/api/data/validate` | POST | 验证数据 |
| `/api/data/preprocess` | POST | 预处理数据 |
| `/api/analyze` | POST | 执行分析 |
| `/api/analyze/stats` | POST | 统计数据 |
| `/api/analyze/group` | POST | 分组聚合 |
| `/api/report` | POST | 生成报告 |
| `/api/report/text` | POST | 生成文本报告 |
| `/api/report/json` | POST | 生成 JSON 报告 |
| `/api/report/html` | POST | 生成 HTML 报告 |
| `/api/report/markdown` | POST | 生成 Markdown 报告 |

### Web 界面

启动 API 服务后，访问 `http://localhost:3000` 即可使用 Web 界面。

Web 界面提供以下功能：
- 拖拽上传数据文件（JSON/CSV/Excel）
- 数据表格展示与筛选
- 数据分析（过滤、分组、统计）
- 图表可视化（柱状图、折线图、饼图）
- 报告生成与导出

## 数据分析示例

### JavaScript/TypeScript API 使用

```typescript
import { loadData, analyze, generateReport } from 'chaosforge-project';

// 加载数据
const dataResult = await loadData({
  type: 'csv',
  path: './data/hospital-records.csv'
});

if (dataResult.success) {
  // 执行分析
  const analysisResult = await analyze(dataResult.data, {
    filters: [
      { field: '科室', operator: 'eq', value: '内科' }
    ],
    groupBy: '医生',
    aggregations: [
      { field: '金额', function: 'sum', alias: '总金额' }
    ]
  });

  // 生成报告
  const report = await generateReport(analysisResult, 'markdown');
  console.log(report);
}
```

### CLI 示例

```bash
# 统计医院各科室收入
npm run cli -- group ./data/hospital-records.csv --by 科室 --field 收入 --agg sum

# 按时间范围筛选数据
npm run cli -- analyze ./data/hospital-records.csv --filter "日期:gte:2024-01-01" --format json
```

## 命令行选项

### 全局选项

| 选项 | 描述 |
|------|------|
| `-o, --output <format>` | 指定输出格式（text/json/csv/html/markdown） |
| `-v, --verbose` | 启用调试输出 |
| `--no-color` | 禁用彩色输出 |

### load 子命令

| 选项 | 描述 |
|------|------|
| `--delimiter <char>` | CSV 分隔符（默认逗号） |
| `--columns` | 指定 CSV 列配置 |
| `--sheet <name\|index>` | Excel 工作表名称或索引 |

### analyze 子命令

| 选项 | 描述 |
|------|------|
| `--filter <criteria>` | 过滤条件（field:operator:value） |
| `--group-by <field>` | 分组字段 |
| `--agg <func>` | 聚合函数（count/sum/avg/min/max） |
| `--sort <field>` | 排序字段 |
| `--order <asc\|desc>` | 排序方向 |

## 数据验证

ChaosForge 支持对数据进行验证，包括：

- 必填字段检查
- 数据类型验证
- 取值范围验证
- 正则表达式匹配
- 自定义验证规则

## 日志系统

ChaosForge 提供独立的日志模块：

```typescript
import { createLogger } from 'chaosforge-project';

const logger = createLogger('MODULE');
logger.debug('调试信息');
logger.info('一般信息');
logger.warn('警告信息');
logger.error('错误信息');
```

日志支持：
- 控制台输出（带 ANSI 颜色）
- 文件输出（按日期自动分割）
- 日志级别配置
- 全局错误捕获

## 测试

```bash
# 运行所有测试
npm test

# 监听模式（持续测试）
npm run test:watch
```

## 开发

```bash
# 热重载编译
npm run dev

# 代码检查
npm run lint
```

## License

MIT

---

## 支持作者

如果您觉得这个项目对您有帮助，欢迎打赏支持！

![Buy Me a Coffee](buymeacoffee.png)

**Buy me a coffee (crypto)**

| 币种 | 地址 |
|------|------|
| BTC | `bc1qc0f5tv577z7yt59tw8sqaq3tey98xehy32frzd` |
| ETH / USDT | `0x3b7b6c47491e4778157f0756102f134d05070704` |
| SOL | `6Xuk373zc6x6XWcAAuqvbWW92zabJdCmN3CSwpsVM6sd` |

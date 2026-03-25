# ChaosForge

ChaosForge is a **hospital business and medical informatization toolkit** providing CLI, API, and Web interface for loading, analyzing, statistics, and report generation on hospital business data.

## Core Features

- **Multi-format data loading**: Supports JSON, CSV, Excel data sources with automatic field type recognition
- **Business analysis engine**: Supports filtering, grouping, aggregation, statistics, sorting, pagination
- **Report generation**: Supports text, JSON, CSV, HTML, Markdown output formats
- **Multiple interaction modes**: CLI command line, REST API, Web interface

## Tech Stack

- **Runtime**: Node.js (ES Modules)
- **Language**: TypeScript
- **CLI Framework**: Commander.js
- **API Framework**: Express.js
- **Data Processing**: csv-parse, xlsx
- **Logging System**: Custom logging module (file output, log levels)
- **Testing Framework**: Vitest

## Project Structure

```
chaosforge-project/
├── src/
│   ├── index.ts          # Core module entry
│   ├── cli.ts            # CLI entry point
│   ├── logger.ts         # Logging module
│   ├── validation.ts     # Data validation
│   ├── loaders/          # Data loaders
│   │   ├── json-loader.ts
│   │   ├── csv-loader.ts
│   │   └── excel-loader.ts
│   ├── engine/           # Analysis engine
│   │   ├── filter.ts     # Filter engine
│   │   ├── statistics.ts # Statistics engine
│   │   ├── group.ts      # Grouping engine
│   │   ├── aggregation.ts # Aggregation engine
│   │   └── analyzer.ts   # Main analyzer class
│   ├── report/           # Report generator
│   │   └── formatters/   # Multi-format output
│   └── api/              # REST API service
│       ├── index.ts      # API main entry
│       ├── cli.ts        # API CLI entry
│       ├── middleware/   # Middleware
│       └── routes/       # Route definitions
├── public/               # Web interface static assets
├── tests/                # Test files
├── data/                 # Sample data directory
└── templates/            # Report template directory
```

## Installation

```bash
# Install dependencies
npm install

# Build TypeScript
npm run build
```

## Usage

### CLI Command Line

```bash
# View help
npm run cli -- --help

# Load JSON data
npm run cli -- load json ./data/sample.json

# Load CSV data
npm run cli -- load csv ./data/sample.csv --delimiter ","

# Statistics analysis
npm run cli -- stats ./data/sample.csv --field 金额

# Group aggregation
npm run cli -- group ./data/sample.csv --by 科室 --field 金额 --agg sum

# Generate report (default text format)
npm run cli -- report ./data/sample.csv --format text

# Specify output format
npm run cli -- report ./data/sample.csv --format html --output report.html
```

### API Service

```bash
# Start API service (default port 3000)
npm run api

# Custom port
npm run api -- --port 8080

# Development mode (hot reload)
npm run api:dev
```

#### API Endpoints

| Endpoint | Method | Description |
|------|------|------|
| `/api/health` | GET | Health check |
| `/api/data/load` | POST | Load data file |
| `/api/data/validate` | POST | Validate data |
| `/api/data/preprocess` | POST | Preprocess data |
| `/api/analyze` | POST | Execute analysis |
| `/api/analyze/stats` | POST | Statistics data |
| `/api/analyze/group` | POST | Group aggregation |
| `/api/report` | POST | Generate report |
| `/api/report/text` | POST | Generate text report |
| `/api/report/json` | POST | Generate JSON report |
| `/api/report/html` | POST | Generate HTML report |
| `/api/report/markdown` | POST | Generate Markdown report |

### Web Interface

After starting the API service, access `http://localhost:3000` to use the Web interface.

Web interface features:
- Drag and drop data file upload (JSON/CSV/Excel)
- Data table display and filtering
- Data analysis (filter, group, statistics)
- Chart visualization (bar chart, line chart, pie chart)
- Report generation and export

## Data Analysis Examples

### JavaScript/TypeScript API Usage

```typescript
import { loadData, analyze, generateReport } from 'chaosforge-project';

// Load data
const dataResult = await loadData({
  type: 'csv',
  path: './data/hospital-records.csv'
});

if (dataResult.success) {
  // Execute analysis
  const analysisResult = await analyze(dataResult.data, {
    filters: [
      { field: '科室', operator: 'eq', value: '内科' }
    ],
    groupBy: '医生',
    aggregations: [
      { field: '金额', function: 'sum', alias: '总金额' }
    ]
  });

  // Generate report
  const report = await generateReport(analysisResult, 'markdown');
  console.log(report);
}
```

### CLI Examples

```bash
# Statistics of hospital department revenue
npm run cli -- group ./data/hospital-records.csv --by 科室 --field 收入 --agg sum

# Filter data by time range
npm run cli -- analyze ./data/hospital-records.csv --filter "日期:gte:2024-01-01" --format json
```

## Command Line Options

### Global Options

| Option | Description |
|------|------|
| `-o, --output <format>` | Specify output format (text/json/csv/html/markdown) |
| `-v, --verbose` | Enable debug output |
| `--no-color` | Disable color output |

### load Subcommand

| Option | Description |
|------|------|
| `--delimiter <char>` | CSV delimiter (default comma) |
| `--columns` | Specify CSV column configuration |
| `--sheet <name\|index>` | Excel worksheet name or index |

### analyze Subcommand

| Option | Description |
|------|------|
| `--filter <criteria>` | Filter criteria (field:operator:value) |
| `--group-by <field>` | Group by field |
| `--agg <func>` | Aggregation function (count/sum/avg/min/max) |
| `--sort <field>` | Sort field |
| `--order <asc\|desc>` | Sort direction |

## Data Validation

ChaosForge supports data validation including:

- Required field checks
- Data type validation
- Value range validation
- Regular expression matching
- Custom validation rules

## Logging System

ChaosForge provides an independent logging module:

```typescript
import { createLogger } from 'chaosforge-project';

const logger = createLogger('MODULE');
logger.debug('Debug info');
logger.info('General info');
logger.warn('Warning info');
logger.error('Error info');
```

Logging features:
- Console output (with ANSI colors)
- File output (auto-split by date)
- Log level configuration
- Global error capture

## Testing

```bash
# Run all tests
npm test

# Watch mode (continuous testing)
npm run test:watch
```

## Development

```bash
# Hot reload compilation
npm run dev

# Code linting
npm run lint
```

## License

MIT

---

## Support the Author

If you find this project helpful, feel free to buy me a coffee! ☕

![Buy Me a Coffee](buymeacoffee.png)

**Buy me a coffee (crypto)**

| Chain | Address |
|-------|---------|
| BTC | `bc1qc0f5tv577z7yt59tw8sqaq3tey98xehy32frzd` |
| ETH / USDT | `0x3b7b6c47491e4778157f0756102f134d05070704` |
| SOL | `6Xuk373zc6x6XWcAAuqvbWW92zabJdCmN3CSwpsVM6sd` |

/**
 * ChaosForge Web Interface
 * 医院业务数据可视化分析平台
 */

// State
const state = {
  apiBase: '/api',
  data: null,
  fields: [],
  currentPage: 1,
  pageSize: 25,
  filteredData: null,
  chart: null,
  groupData: null
};

// DOM Elements
const elements = {
  // Tabs
  tabBtns: document.querySelectorAll('.tab-btn[data-tab]'),
  panels: document.querySelectorAll('.panel'),

  // Data Panel
  uploadZone: document.getElementById('upload-zone'),
  fileInput: document.getElementById('file-input'),
  btnSelectFile: document.getElementById('btn-select-file'),
  dataSourceForm: document.getElementById('data-source-form'),
  sourceFilename: document.getElementById('source-filename'),
  sourceType: document.getElementById('source-type'),
  csvOptions: document.getElementById('csv-options'),
  excelOptions: document.getElementById('excel-options'),
  csvDelimiter: document.getElementById('csv-delimiter'),
  csvHeader: document.getElementById('csv-header'),
  excelSheetIndex: document.getElementById('excel-sheet-index'),
  btnLoadData: document.getElementById('btn-load-data'),
  btnCancelLoad: document.getElementById('btn-cancel-load'),
  loadingIndicator: document.getElementById('loading-indicator'),
  dataInfo: document.getElementById('data-info'),
  infoRecordCount: document.getElementById('info-record-count'),
  infoFieldCount: document.getElementById('info-field-count'),
  infoDataType: document.getElementById('info-data-type'),
  fieldTags: document.getElementById('field-tags'),

  // Table Panel
  tableHead: document.getElementById('table-head'),
  tableBody: document.getElementById('table-body'),
  tableSearch: document.getElementById('table-search'),
  pageSizeSelect: document.getElementById('page-size-select'),
  btnPrevPage: document.getElementById('btn-prev-page'),
  btnNextPage: document.getElementById('btn-next-page'),
  pageInfo: document.getElementById('page-info'),

  // Analysis Panel
  analysisTabs: document.querySelectorAll('.tab-btn[data-analysis]'),
  filterRules: document.getElementById('filter-rules'),
  btnAddFilter: document.getElementById('btn-add-filter'),
  btnApplyFilter: document.getElementById('btn-apply-filter'),
  filterResult: document.getElementById('filter-result'),
  filterCount: document.getElementById('filter-count'),
  btnViewFiltered: document.getElementById('btn-view-filtered'),
  statsField: document.getElementById('stats-field'),
  btnComputeStats: document.getElementById('btn-compute-stats'),
  statsResult: document.getElementById('stats-result'),
  statsGrid: document.getElementById('stats-grid'),
  groupField: document.getElementById('group-field'),
  aggField: document.getElementById('agg-field'),
  aggFunction: document.getElementById('agg-function'),
  btnComputeGroup: document.getElementById('btn-compute-group'),
  groupResult: document.getElementById('group-result'),
  groupTableBody: document.getElementById('group-table-body'),
  btnVisualizeGroup: document.getElementById('btn-visualize-group'),

  // Chart Panel
  mainChart: document.getElementById('main-chart'),
  chartTypeSelect: document.getElementById('chart-type-select'),
  chartXField: document.getElementById('chart-x-field'),
  chartYField: document.getElementById('chart-y-field'),
  btnUpdateChart: document.getElementById('btn-update-chart'),

  // Report Panel
  reportFormat: document.getElementById('report-format'),
  reportIncludeData: document.getElementById('report-include-data'),
  reportIncludeStats: document.getElementById('report-include-stats'),
  reportIncludeChart: document.getElementById('report-include-chart'),
  btnGenerateReport: document.getElementById('btn-generate-report'),
  reportPreview: document.getElementById('report-preview'),
  reportContent: document.getElementById('report-content'),
  btnDownloadReport: document.getElementById('btn-download-report'),
  btnCopyReport: document.getElementById('btn-copy-report'),

  // Modal
  modalContainer: document.getElementById('modal-container'),
  modalTitle: document.getElementById('modal-title'),
  modalBody: document.getElementById('modal-body'),
  modalClose: document.getElementById('modal-close'),

  // Footer
  statusText: document.getElementById('status-text'),
  apiStatus: document.getElementById('api-status'),

  // Header buttons
  btnApiDocs: document.getElementById('btn-api-docs'),
  btnAbout: document.getElementById('btn-about')
};

// API Helper
async function apiRequest(endpoint, options = {}) {
  try {
    const response = await fetch(`${state.apiBase}${endpoint}`, {
      headers: {
        'Content-Type': 'application/json'
      },
      ...options
    });
    return await response.json();
  } catch (error) {
    console.error('API request failed:', error);
    throw error;
  }
}

// Tab Navigation
elements.tabBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    const tab = btn.dataset.tab;
    elements.tabBtns.forEach(b => b.classList.remove('active'));
    elements.panels.forEach(p => p.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById(`panel-${tab}`).classList.add('active');
    updateStatus(`切换到 ${tab} 面板`);
  });
});

// File Upload
elements.btnSelectFile.addEventListener('click', () => {
  elements.fileInput.click();
});

elements.fileInput.addEventListener('change', (e) => {
  const file = e.target.files[0];
  if (file) {
    handleFileSelect(file);
  }
});

elements.uploadZone.addEventListener('dragover', (e) => {
  e.preventDefault();
  elements.uploadZone.classList.add('dragover');
});

elements.uploadZone.addEventListener('dragleave', () => {
  elements.uploadZone.classList.remove('dragover');
});

elements.uploadZone.addEventListener('drop', (e) => {
  e.preventDefault();
  elements.uploadZone.classList.remove('dragover');
  const file = e.dataTransfer.files[0];
  if (file) {
    handleFileSelect(file);
  }
});

function handleFileSelect(file) {
  const ext = file.name.split('.').pop().toLowerCase();
  let type = 'json';
  if (ext === 'csv') type = 'csv';
  else if (['xlsx', 'xls'].includes(ext)) type = 'excel';

  elements.sourceFilename.value = file.name;
  elements.sourceType.value = type;
  elements.csvOptions.style.display = type === 'csv' ? 'flex' : 'none';
  elements.excelOptions.style.display = type === 'excel' ? 'flex' : 'none';
  elements.uploadZone.style.display = 'none';
  elements.dataSourceForm.style.display = 'block';
}

elements.btnCancelLoad.addEventListener('click', () => {
  resetUploadForm();
});

elements.sourceType.addEventListener('change', () => {
  const type = elements.sourceType.value;
  elements.csvOptions.style.display = type === 'csv' ? 'flex' : 'none';
  elements.excelOptions.style.display = type === 'excel' ? 'flex' : 'none';
});

elements.btnLoadData.addEventListener('click', async () => {
  const file = elements.fileInput.files[0];
  if (!file) {
    updateStatus('请先选择文件');
    return;
  }

  elements.dataSourceForm.style.display = 'none';
  elements.loadingIndicator.style.display = 'flex';
  updateStatus('正在加载数据...');

  try {
    const formData = new FormData();
    formData.append('file', file);

    const endpoint = elements.sourceType.value === 'excel' ? '/data/load' : `/data/load`;
    let params = '';

    if (elements.sourceType.value === 'csv') {
      params = `?delimiter=${encodeURIComponent(elements.csvDelimiter.value)}&header=${elements.csvHeader.checked}`;
    } else if (elements.sourceType.value === 'excel') {
      params = `?sheetIndex=${elements.excelSheetIndex.value}`;
    }

    const response = await fetch(`${state.apiBase}${endpoint}${params}`, {
      method: 'POST',
      body: formData
    });

    const result = await response.json();

    if (result.success) {
      state.data = result.data;
      state.filteredData = result.data;
      state.fields = result.metadata?.fields || [];

      displayDataInfo(result.metadata);
      updateFieldSelects();
      renderTable();
      updateStatus(`成功加载 ${state.data.length} 条记录`);
      checkApiStatus(true);

      // Switch to table view
      elements.tabBtns.forEach(b => b.classList.remove('active'));
      elements.panels.forEach(p => p.classList.remove('active'));
      document.querySelector('[data-tab="table"]').classList.add('active');
      document.getElementById('panel-table').classList.add('active');
    } else {
      updateStatus('加载失败: ' + (result.errors?.[0]?.message || '未知错误'));
    }
  } catch (error) {
    updateStatus('加载失败: ' + error.message);
  } finally {
    elements.loadingIndicator.style.display = 'none';
  }
});

function resetUploadForm() {
  elements.uploadZone.style.display = 'flex';
  elements.dataSourceForm.style.display = 'none';
  elements.fileInput.value = '';
  elements.sourceFilename.value = '';
}

function displayDataInfo(metadata) {
  elements.dataInfo.style.display = 'block';
  elements.infoRecordCount.textContent = metadata?.recordCount || state.data.length;
  elements.infoFieldCount.textContent = state.fields.length;
  elements.infoDataType.textContent = elements.sourceType.value.toUpperCase();

  elements.fieldTags.innerHTML = state.fields.map(f =>
    `<span class="field-tag">${f}</span>`
  ).join('');
}

function updateFieldSelects() {
  const selects = [
    elements.statsField,
    elements.groupField,
    elements.aggField,
    elements.chartXField,
    elements.chartYField
  ];

  const filterFieldSelects = document.querySelectorAll('.filter-field');

  selects.forEach(select => {
    if (!select) return;
    const currentValue = select.value;
    select.innerHTML = '<option value="">选择字段</option>' +
      state.fields.map(f => `<option value="${f}">${f}</option>`).join('');
    select.value = currentValue;
  });

  filterFieldSelects.forEach(select => {
    const currentValue = select.value;
    select.innerHTML = '<option value="">选择字段</option>' +
      state.fields.map(f => `<option value="${f}">${f}</option>`).join('');
    select.value = currentValue;
  });
}

// Table Rendering
function renderTable() {
  const data = state.filteredData || state.data;
  const start = (state.currentPage - 1) * state.pageSize;
  const end = start + state.pageSize;
  const pageData = data.slice(start, end);

  // Header
  elements.tableHead.innerHTML = `<tr>${state.fields.map(f => `<th>${f}</th>`).join('')}</tr>`;

  // Body
  elements.tableBody.innerHTML = pageData.map(row => {
    return `<tr>${state.fields.map(f => `<td>${formatCellValue(row[f])}</td>`).join('')}</tr>`;
  }).join('');

  // Pagination
  const totalPages = Math.ceil(data.length / state.pageSize);
  elements.btnPrevPage.disabled = state.currentPage <= 1;
  elements.btnNextPage.disabled = state.currentPage >= totalPages;
  elements.pageInfo.textContent = `第 ${state.currentPage} 页，共 ${totalPages} 页`;
}

function formatCellValue(value) {
  if (value === null || value === undefined) return '<span class="null-value">-</span>';
  if (typeof value === 'boolean') return value ? '是' : '否';
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
}

// Table Events
elements.tableSearch.addEventListener('input', (e) => {
  const query = e.target.value.toLowerCase();
  if (!query) {
    state.filteredData = state.data;
  } else {
    state.filteredData = state.data.filter(row =>
      state.fields.some(f => String(row[f]).toLowerCase().includes(query))
    );
  }
  state.currentPage = 1;
  renderTable();
});

elements.pageSizeSelect.addEventListener('change', (e) => {
  state.pageSize = parseInt(e.target.value);
  state.currentPage = 1;
  renderTable();
});

elements.btnPrevPage.addEventListener('click', () => {
  if (state.currentPage > 1) {
    state.currentPage--;
    renderTable();
  }
});

elements.btnNextPage.addEventListener('click', () => {
  const totalPages = Math.ceil((state.filteredData || state.data).length / state.pageSize);
  if (state.currentPage < totalPages) {
    state.currentPage++;
    renderTable();
  }
});

// Analysis
elements.analysisTabs.forEach(btn => {
  btn.addEventListener('click', () => {
    const analysis = btn.dataset.analysis;
    elements.analysisTabs.forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.analysis-content').forEach(c => c.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById(`analysis-${analysis}`).classList.add('active');
  });
});

elements.btnAddFilter.addEventListener('click', () => {
  const filterRule = document.createElement('div');
  filterRule.className = 'filter-rule';
  filterRule.innerHTML = `
    <select class="filter-field">
      <option value="">选择字段</option>
      ${state.fields.map(f => `<option value="${f}">${f}</option>`).join('')}
    </select>
    <select class="filter-operator">
      <option value="eq">等于</option>
      <option value="ne">不等于</option>
      <option value="gt">大于</option>
      <option value="gte">大于等于</option>
      <option value="lt">小于</option>
      <option value="lte">小于等于</option>
      <option value="contains">包含</option>
      <option value="in">在列表中</option>
    </select>
    <input type="text" class="filter-value" placeholder="值">
    <button class="btn btn-icon" onclick="removeFilterRule(this)">✕</button>
  `;
  elements.filterRules.appendChild(filterRule);
});

window.removeFilterRule = function(btn) {
  const rule = btn.closest('.filter-rule');
  const container = rule.parentElement;
  if (container.querySelectorAll('.filter-rule').length > 1) {
    container.removeChild(rule);
  } else {
    rule.querySelectorAll('select, input').forEach(el => el.value = '');
  }
};

elements.btnApplyFilter.addEventListener('click', async () => {
  const rules = [];
  document.querySelectorAll('.filter-rule').forEach(rule => {
    const field = rule.querySelector('.filter-field').value;
    const operator = rule.querySelector('.filter-operator').value;
    const value = rule.querySelector('.filter-value').value;
    if (field && operator && value) {
      rules.push({ field, operator, value });
    }
  });

  if (rules.length === 0) {
    updateStatus('请至少添加一个筛选条件');
    return;
  }

  updateStatus('正在筛选...');

  try {
    const response = await apiRequest('/analyze/filter', {
      method: 'POST',
      body: JSON.stringify({
        data: state.data,
        filters: rules
      })
    });

    if (response.success) {
      state.filteredData = response.data;
      elements.filterCount.textContent = state.filteredData.length;
      elements.filterResult.style.display = 'block';
      renderTable();
      updateStatus(`筛选完成，匹配 ${state.filteredData.length} 条记录`);
    }
  } catch (error) {
    updateStatus('筛选失败: ' + error.message);
  }
});

elements.btnViewFiltered.addEventListener('click', () => {
  elements.tabBtns.forEach(b => b.classList.remove('active'));
  elements.panels.forEach(p => p.classList.remove('active'));
  document.querySelector('[data-tab="table"]').classList.add('active');
  document.getElementById('panel-table').classList.add('active');
  state.currentPage = 1;
  renderTable();
});

elements.btnComputeStats.addEventListener('click', async () => {
  const field = elements.statsField.value;
  if (!field) {
    updateStatus('请选择字段');
    return;
  }

  updateStatus('正在计算统计...');

  try {
    const response = await apiRequest('/analyze/stats', {
      method: 'POST',
      body: JSON.stringify({
        data: state.filteredData || state.data,
        field
      })
    });

    if (response.success) {
      const stats = response.statistics;
      elements.statsGrid.innerHTML = Object.entries(stats).map(([key, value]) => `
        <div class="stat-item">
          <label>${getStatLabel(key)}</label>
          <div class="stat-value">${formatStatValue(value)}</div>
        </div>
      `).join('');
      elements.statsResult.style.display = 'block';
      updateStatus('统计计算完成');
    }
  } catch (error) {
    updateStatus('统计计算失败: ' + error.message);
  }
});

function getStatLabel(key) {
  const labels = {
    count: '计数',
    sum: '总和',
    avg: '平均值',
    min: '最小值',
    max: '最大值',
    stdDev: '标准差',
    variance: '方差',
    missing: '缺失值'
  };
  return labels[key] || key;
}

function formatStatValue(value) {
  if (value === null || value === undefined) return '-';
  if (typeof value === 'number') {
    return Number.isInteger(value) ? value.toLocaleString() : value.toFixed(2);
  }
  return String(value);
}

elements.btnComputeGroup.addEventListener('click', async () => {
  const groupField = elements.groupField.value;
  const aggField = elements.aggField.value;
  const aggFunc = elements.aggFunction.value;

  if (!groupField || !aggField) {
    updateStatus('请选择分组字段和聚合字段');
    return;
  }

  updateStatus('正在计算分组...');

  try {
    const response = await apiRequest('/analyze/group', {
      method: 'POST',
      body: JSON.stringify({
        data: state.filteredData || state.data,
        groupField,
        aggField,
        aggFunc
      })
    });

    if (response.success) {
      state.groupData = response.groups;
      elements.groupTableBody.innerHTML = response.groups.map(g =>
        `<tr><td>${g[groupField]}</td><td>${formatStatValue(g.aggregatedValue)}</td></tr>`
      ).join('');
      elements.groupResult.style.display = 'block';
      updateStatus('分组计算完成');
    }
  } catch (error) {
    updateStatus('分组计算失败: ' + error.message);
  }
});

elements.btnVisualizeGroup.addEventListener('click', () => {
  if (!state.groupData || state.groupData.length === 0) return;

  const groupField = elements.groupField.value;
  const chartType = elements.chartTypeSelect.value;

  elements.chartXField.value = groupField;
  elements.chartYField.value = elements.aggField.value;

  updateChart(chartType);
  elements.tabBtns.forEach(b => b.classList.remove('active'));
  elements.panels.forEach(p => p.classList.remove('active'));
  document.querySelector('[data-tab="charts"]').classList.add('active');
  document.getElementById('panel-charts').classList.add('active');
});

// Chart
elements.btnUpdateChart.addEventListener('click', () => {
  const chartType = elements.chartTypeSelect.value;
  updateChart(chartType);
});

function updateChart(chartType) {
  const xField = elements.chartXField.value;
  const yField = elements.chartYField.value;

  if (!xField || !yField) {
    updateStatus('请选择 X 轴和 Y 轴字段');
    return;
  }

  let labels, values;

  if (state.groupData && state.groupData.length > 0) {
    labels = state.groupData.map(g => g[xField]);
    values = state.groupData.map(g => g.aggregatedValue);
  } else {
    labels = state.filteredData.slice(0, 20).map((d, i) => d[xField] ?? i);
    values = state.filteredData.slice(0, 20).map(d => parseFloat(d[yField]) || 0);
  }

  if (state.chart) {
    state.chart.destroy();
  }

  const ctx = elements.mainChart.getContext('2d');
  state.chart = new Chart(ctx, {
    type: chartType,
    data: {
      labels,
      datasets: [{
        label: yField,
        data: values,
        backgroundColor: [
          'rgba(37, 99, 235, 0.5)',
          'rgba(16, 185, 129, 0.5)',
          'rgba(245, 158, 11, 0.5)',
          'rgba(239, 68, 68, 0.5)',
          'rgba(139, 92, 246, 0.5)',
          'rgba(236, 72, 153, 0.5)'
        ],
        borderColor: [
          'rgb(37, 99, 235)',
          'rgb(16, 185, 129)',
          'rgb(245, 158, 11)',
          'rgb(239, 68, 68)',
          'rgb(139, 92, 246)',
          'rgb(236, 72, 153)'
        ],
        borderWidth: 1
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          display: chartType === 'pie' || chartType === 'doughnut'
        }
      }
    }
  });

  updateStatus('图表已更新');
}

// Report
elements.btnGenerateReport.addEventListener('click', async () => {
  updateStatus('正在生成报告...');

  try {
    const format = elements.reportFormat.value;
    const endpoint = `/report/${format}`;

    const response = await apiRequest(endpoint, {
      method: 'POST',
      body: JSON.stringify({
        data: state.filteredData || state.data,
        statistics: elements.reportIncludeStats.checked ? await computeAllStats() : null,
        format
      })
    });

    if (response.success || response.content) {
      elements.reportContent.textContent = response.content || JSON.stringify(response, null, 2);
      elements.reportPreview.style.display = 'block';
      updateStatus('报告生成完成');
    }
  } catch (error) {
    updateStatus('报告生成失败: ' + error.message);
  }
});

async function computeAllStats() {
  const stats = {};
  for (const field of state.fields.slice(0, 5)) {
    try {
      const response = await apiRequest('/analyze/stats', {
        method: 'POST',
        body: JSON.stringify({
          data: state.filteredData || state.data,
          field
        })
      });
      if (response.success) {
        stats[field] = response.statistics;
      }
    } catch (e) {
      // skip
    }
  }
  return stats;
}

elements.btnDownloadReport.addEventListener('click', () => {
  const content = elements.reportContent.textContent;
  const format = elements.reportFormat.value;
  const ext = format === 'markdown' ? 'md' : format;
  const filename = `chaosforge-report.${ext}`;

  const blob = new Blob([content], { type: 'text/plain' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);

  updateStatus('报告已下载');
});

elements.btnCopyReport.addEventListener('click', () => {
  const content = elements.reportContent.textContent;
  navigator.clipboard.writeText(content).then(() => {
    updateStatus('报告内容已复制到剪贴板');
  });
});

// Modal
elements.btnApiDocs.addEventListener('click', async () => {
  try {
    const response = await apiRequest('');
    showModal('API 文档', `
      <h4>ChaosForge API</h4>
      <p>版本: ${response.version}</p>
      <p>描述: ${response.description}</p>
      <h4>端点</h4>
      <pre>${JSON.stringify(response.endpoints, null, 2)}</pre>
    `);
  } catch (error) {
    showModal('API 文档', '<p>无法获取 API 文档，请确保 API 服务器正在运行。</p>');
  }
});

elements.btnAbout.addEventListener('click', () => {
  showModal('关于 ChaosForge', `
    <h4>ChaosForge</h4>
    <p>版本: 1.0.0</p>
    <p>医院业务数据可视化分析平台</p>
    <p>支持数据加载、筛选分析、统计计算、分组聚合和报告生成。</p>
    <h4>功能特性</h4>
    <ul>
      <li>多数据源支持：JSON、CSV、Excel</li>
      <li>数据筛选与过滤</li>
      <li>统计分析（计数、求和、平均、最值等）</li>
      <li>分组聚合</li>
      <li>可视化图表</li>
      <li>多格式报告生成</li>
    </ul>
  `);
});

elements.modalClose.addEventListener('click', () => {
  elements.modalContainer.style.display = 'none';
});

elements.modalContainer.addEventListener('click', (e) => {
  if (e.target === elements.modalContainer) {
    elements.modalContainer.style.display = 'none';
  }
});

function showModal(title, content) {
  elements.modalTitle.textContent = title;
  elements.modalBody.innerHTML = content;
  elements.modalContainer.style.display = 'flex';
}

// Status
function updateStatus(text) {
  elements.statusText.textContent = text;
}

async function checkApiStatus(connected = null) {
  if (connected === null) {
    try {
      const response = await fetch(`${state.apiBase}/health`);
      const data = await response.json();
      connected = data.success;
    } catch {
      connected = false;
    }
  }

  if (connected) {
    elements.apiStatus.textContent = 'API: 已连接';
    elements.apiStatus.classList.add('connected');
  } else {
    elements.apiStatus.textContent = 'API: 未连接';
    elements.apiStatus.classList.remove('connected');
  }
}

// Initialize
async function init() {
  updateStatus('就绪');
  await checkApiStatus();

  // Check if API is available, if not use local processing
  if (!elements.apiStatus.classList.contains('connected')) {
    updateStatus('API 未连接，部分功能可能受限');
  }
}

init();
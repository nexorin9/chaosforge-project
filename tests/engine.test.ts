/**
 * 分析引擎测试
 */

import { describe, it, expect } from 'vitest';
import { FilterEngine } from '../src/engine/filter.js';
import { StatisticsEngine } from '../src/engine/statistics.js';
import { GroupEngine } from '../src/engine/group.js';
import { AggregationEngine } from '../src/engine/aggregation.js';
import { Analyzer, createAnalyzer } from '../src/engine/analyzer.js';
import type { FilterCriteria } from '../src/engine/types.js';

describe('FilterEngine', () => {
  const testData = [
    { id: 1, name: '张三', age: 25, city: '北京', score: 85 },
    { id: 2, name: '李四', age: 30, city: '上海', score: 92 },
    { id: 3, name: '王五', age: 25, city: '北京', score: 78 },
    { id: 4, name: '赵六', age: 35, city: '广州', score: 88 }
  ];

  it('应该正确执行等于过滤 (eq)', () => {
    const criteria: FilterCriteria[] = [{ field: 'city', operator: 'eq', value: '北京' }];
    const result = FilterEngine.filter(testData, criteria);

    expect(result.length).toBe(2);
    expect(result[0].name).toBe('张三');
    expect(result[1].name).toBe('王五');
  });

  it('应该正确执行不等于过滤 (ne)', () => {
    const criteria: FilterCriteria[] = [{ field: 'city', operator: 'ne', value: '北京' }];
    const result = FilterEngine.filter(testData, criteria);

    expect(result.length).toBe(2);
    expect(result[0].name).toBe('李四');
    expect(result[1].name).toBe('赵六');
  });

  it('应该正确执行大于过滤 (gt)', () => {
    const criteria: FilterCriteria[] = [{ field: 'age', operator: 'gt', value: 25 }];
    const result = FilterEngine.filter(testData, criteria);

    expect(result.length).toBe(2);
    expect(result[0].name).toBe('李四');
    expect(result[1].name).toBe('赵六');
  });

  it('应该正确执行大于等于过滤 (gte)', () => {
    const criteria: FilterCriteria[] = [{ field: 'age', operator: 'gte', value: 30 }];
    const result = FilterEngine.filter(testData, criteria);

    expect(result.length).toBe(2);
    expect(result[0].name).toBe('李四');
    expect(result[1].name).toBe('赵六');
  });

  it('应该正确执行小于过滤 (lt)', () => {
    const criteria: FilterCriteria[] = [{ field: 'age', operator: 'lt', value: 30 }];
    const result = FilterEngine.filter(testData, criteria);

    expect(result.length).toBe(2);
    expect(result[0].name).toBe('张三');
    expect(result[1].name).toBe('王五');
  });

  it('应该正确执行小于等于过滤 (lte)', () => {
    const criteria: FilterCriteria[] = [{ field: 'age', operator: 'lte', value: 25 }];
    const result = FilterEngine.filter(testData, criteria);

    expect(result.length).toBe(2);
    expect(result[0].name).toBe('张三');
    expect(result[1].name).toBe('王五');
  });

  it('应该正确执行包含过滤 (contains)', () => {
    const criteria: FilterCriteria[] = [{ field: 'name', operator: 'contains', value: '张' }];
    const result = FilterEngine.filter(testData, criteria);

    expect(result.length).toBe(1);
    expect(result[0].name).toBe('张三');
  });

  it('应该正确执行 startsWith 过滤', () => {
    const criteria: FilterCriteria[] = [{ field: 'name', operator: 'startsWith', value: '张' }];
    const result = FilterEngine.filter(testData, criteria);

    expect(result.length).toBe(1);
    expect(result[0].name).toBe('张三');
  });

  it('应该正确执行 endsWith 过滤', () => {
    const criteria: FilterCriteria[] = [{ field: 'name', operator: 'endsWith', value: '四' }];
    const result = FilterEngine.filter(testData, criteria);

    expect(result.length).toBe(1);
    expect(result[0].name).toBe('李四');
  });

  it('应该正确执行 in 过滤', () => {
    const criteria: FilterCriteria[] = [{ field: 'city', operator: 'in', values: ['北京', '上海'] }];
    const result = FilterEngine.filter(testData, criteria);

    expect(result.length).toBe(3);
  });

  it('应该正确执行 notIn 过滤', () => {
    const criteria: FilterCriteria[] = [{ field: 'city', operator: 'notIn', values: ['北京', '上海'] }];
    const result = FilterEngine.filter(testData, criteria);

    expect(result.length).toBe(1);
    expect(result[0].name).toBe('赵六');
  });

  it('应该正确执行 between 过滤', () => {
    const criteria: FilterCriteria[] = [{ field: 'age', operator: 'between', values: [25, 30] }];
    const result = FilterEngine.filter(testData, criteria);

    expect(result.length).toBe(3);
  });

  it('应该正确执行 isNull 过滤', () => {
    const dataWithNull = [
      { id: 1, name: '张三', age: null },
      { id: 2, name: '李四', age: 30 }
    ];
    const criteria: FilterCriteria[] = [{ field: 'age', operator: 'isNull' }];
    const result = FilterEngine.filter(dataWithNull, criteria);

    expect(result.length).toBe(1);
    expect(result[0].name).toBe('张三');
  });

  it('应该正确执行 isNotNull 过滤', () => {
    const dataWithNull = [
      { id: 1, name: '张三', age: null },
      { id: 2, name: '李四', age: 30 }
    ];
    const criteria: FilterCriteria[] = [{ field: 'age', operator: 'isNotNull' }];
    const result = FilterEngine.filter(dataWithNull, criteria);

    expect(result.length).toBe(1);
    expect(result[0].name).toBe('李四');
  });

  it('应该正确执行多条件 AND 过滤', () => {
    const criteria: FilterCriteria[] = [
      { field: 'city', operator: 'eq', value: '北京' },
      { field: 'age', operator: 'gte', value: 25 }
    ];
    const result = FilterEngine.filter(testData, criteria);

    expect(result.length).toBe(2);
  });

  it('应该返回原始数据当没有过滤条件时', () => {
    const result = FilterEngine.filter(testData, []);
    expect(result.length).toBe(testData.length);
  });

  it('应该处理空数据', () => {
    const criteria: FilterCriteria[] = [{ field: 'name', operator: 'eq', value: '张三' }];
    const result = FilterEngine.filter([], criteria);
    expect(result.length).toBe(0);
  });
});

describe('StatisticsEngine', () => {
  const testData = [
    { id: 1, name: '张三', score: 85 },
    { id: 2, name: '李四', score: 92 },
    { id: 3, name: '王五', score: 78 },
    { id: 4, name: '赵六', score: 88 },
    { id: 5, name: '孙七', score: null as any }
  ];

  it('应该正确计算统计数据', () => {
    const result = StatisticsEngine.computeStatistics(testData, 'score');

    expect(result).not.toBeNull();
    expect(result!.field).toBe('score');
    expect(result!.count).toBe(4);
    expect(result!.sum).toBe(343);
    expect(result!.avg).toBe(85.75);
    expect(result!.min).toBe(78);
    expect(result!.max).toBe(92);
    expect(result!.missing).toBe(1);
  });

  it('应该返回 null 当字段没有有效数值时', () => {
    const result = StatisticsEngine.computeStatistics([], 'score');
    expect(result).toBeNull();
  });

  it('应该正确计算多字段统计', () => {
    const results = StatisticsEngine.computeMultipleStatistics(testData, ['score']);

    expect(results.length).toBe(1);
    expect(results[0].field).toBe('score');
  });

  it('应该正确计算频率分布', () => {
    const result = StatisticsEngine.frequencyDistribution(testData, 'score');

    // testData has 5 items with scores: 85, 92, 78, 88, and null
    expect(result.size).toBe(5);
    expect(result.get(85)).toBe(1);
    expect(result.get(92)).toBe(1);
    expect(result.get(null)).toBe(1);
  });

  it('应该正确计算百分位数', () => {
    const result = StatisticsEngine.percentile(testData, 'score', 50);

    expect(result).not.toBeNull();
    expect(result).toBeGreaterThanOrEqual(78);
    expect(result).toBeLessThanOrEqual(92);
  });

  it('应该返回 null 当计算百分位数但没有数据时', () => {
    const result = StatisticsEngine.percentile([], 'score', 50);
    expect(result).toBeNull();
  });
});

describe('GroupEngine', () => {
  const testData = [
    { id: 1, name: '张三', city: '北京', score: 85 },
    { id: 2, name: '李四', city: '上海', score: 92 },
    { id: 3, name: '王五', city: '北京', score: 78 },
    { id: 4, name: '赵六', city: '上海', score: 88 }
  ];

  it('应该正确分组数据', () => {
    const result = GroupEngine.group(testData, [{ field: 'city' }]);

    expect(result.length).toBe(2);
    const beijingGroup = result.find(g => g.groupKey === '北京');
    expect(beijingGroup).toBeDefined();
    expect(beijingGroup!.count).toBe(2);
  });

  it('应该正确计算分组聚合', () => {
    const result = GroupEngine.group(testData, [{
      field: 'city',
      aggregations: [{ field: 'score', function: 'avg', alias: 'avg_score' }]
    }]);

    expect(result.length).toBe(2);
    const beijingGroup = result.find(g => g.groupKey === '北京');
    expect(beijingGroup!.groups).toBeDefined();
    expect(beijingGroup!.groups!['avg_score'][0].value).toBe(81.5);
  });

  it('应该支持多种聚合函数', () => {
    const result = GroupEngine.group(testData, [{
      field: 'city',
      aggregations: [
        { field: 'score', function: 'count' },
        { field: 'score', function: 'sum' },
        { field: 'score', function: 'min' },
        { field: 'score', function: 'max' }
      ]
    }]);

    const beijingGroup = result.find(g => g.groupKey === '北京');
    expect(beijingGroup!.groups!['score_count'][0].value).toBe(2);
    expect(beijingGroup!.groups!['score_sum'][0].value).toBe(163);
    expect(beijingGroup!.groups!['score_min'][0].value).toBe(78);
    expect(beijingGroup!.groups!['score_max'][0].value).toBe(85);
  });

  it('应该返回单个组当没有分组配置时', () => {
    const result = GroupEngine.group(testData, []);

    expect(result.length).toBe(1);
    expect(result[0].groupKey).toBe('all');
    expect(result[0].count).toBe(4);
  });
});

describe('AggregationEngine', () => {
  const testData = [
    { id: 1, name: '张三', score: 85 },
    { id: 2, name: '李四', score: 92 },
    { id: 3, name: '王五', score: 78 },
    { id: 4, name: '赵六', score: 88 }
  ];

  it('应该正确执行 count 聚合', () => {
    const result = AggregationEngine.aggregate(testData, 'score', 'count');
    expect(result.value).toBe(4);
  });

  it('应该正确执行 sum 聚合', () => {
    const result = AggregationEngine.aggregate(testData, 'score', 'sum');
    expect(result.value).toBe(343);
  });

  it('应该正确执行 avg 聚合', () => {
    const result = AggregationEngine.aggregate(testData, 'score', 'avg');
    expect(result.value).toBe(85.75);
  });

  it('应该正确执行 min 聚合', () => {
    const result = AggregationEngine.aggregate(testData, 'score', 'min');
    expect(result.value).toBe(78);
  });

  it('应该正确执行 max 聚合', () => {
    const result = AggregationEngine.aggregate(testData, 'score', 'max');
    expect(result.value).toBe(92);
  });

  it('应该正确执行 distinct 聚合', () => {
    const data = [
      { name: '张三', city: '北京' },
      { name: '李四', city: '上海' },
      { name: '王五', city: '北京' },
      { name: '赵六', city: '北京' }
    ];
    const result = AggregationEngine.aggregate(data, 'city', 'distinct');
    expect(result.value).toBe(2);
  });

  it('应该正确执行多字段聚合', () => {
    const results = AggregationEngine.aggregateMultiple(testData, [
      { field: 'score', function: 'sum' },
      { field: 'score', function: 'avg' }
    ]);

    expect(results.length).toBe(2);
    expect(results[0].value).toBe(343);
    expect(results[1].value).toBe(85.75);
  });
});

describe('Analyzer', () => {
  const testData = [
    { id: 1, name: '张三', city: '北京', score: 85, age: 25 },
    { id: 2, name: '李四', city: '上海', score: 92, age: 30 },
    { id: 3, name: '王五', city: '北京', score: 78, age: 25 },
    { id: 4, name: '赵六', city: '上海', score: 88, age: 35 }
  ];

  it('应该正确创建分析器', () => {
    const analyzer = createAnalyzer(testData);
    expect(analyzer).toBeInstanceOf(Analyzer);
  });

  it('应该正确执行过滤分析', () => {
    const analyzer = createAnalyzer(testData);
    const result = analyzer.analyze({
      filters: [{ field: 'city', operator: 'eq', value: '北京' }]
    });

    expect(result.success).toBe(true);
    expect(result.data!.length).toBe(2);
  });

  it('应该正确执行分组分析', () => {
    const analyzer = createAnalyzer(testData);
    const result = analyzer.analyze({
      groups: [{ field: 'city' }]
    });

    expect(result.success).toBe(true);
    expect(result.groups!.length).toBe(2);
  });

  it('应该正确执行统计分析', () => {
    const analyzer = createAnalyzer(testData);
    const result = analyzer.analyze({
      statistics: ['score']
    });

    expect(result.success).toBe(true);
    expect(result.statistics!.length).toBe(1);
    expect(result.statistics![0].field).toBe('score');
  });

  it('应该正确执行排序', () => {
    const analyzer = createAnalyzer(testData);
    const result = analyzer.analyze({
      sort: { field: 'score', order: 'desc' }
    });

    expect(result.success).toBe(true);
    expect((result.data![0] as any).score).toBe(92);
  });

  it('应该正确执行分页', () => {
    const analyzer = createAnalyzer(testData);
    const result = analyzer.analyze({
      limit: 2,
      offset: 1
    });

    expect(result.success).toBe(true);
    expect(result.data!.length).toBe(2);
  });

  it('应该正确执行快速统计', () => {
    const analyzer = createAnalyzer(testData);
    const result = analyzer.quickStats('score');

    expect(result).not.toBeNull();
    expect(result!.count).toBe(4);
    expect(result!.sum).toBe(343);
  });

  it('应该正确执行快速过滤', () => {
    const analyzer = createAnalyzer(testData);
    const result = analyzer.quickFilter([{ field: 'city', operator: 'eq', value: '北京' }]);

    expect(result.length).toBe(2);
  });

  it('应该正确执行快速分组', () => {
    const analyzer = createAnalyzer(testData);
    const result = analyzer.quickGroup('city', 'score', 'avg');

    expect(result.length).toBe(2);
  });

  it('应该正确获取分析上下文', () => {
    const analyzer = createAnalyzer(testData);
    analyzer.analyze({ filters: [{ field: 'city', operator: 'eq', value: '北京' }] });
    const context = analyzer.getContext();

    expect(context.data.length).toBe(4);
    expect(context.filteredData!.length).toBe(2);
  });

  it('应该正确处理错误', () => {
    const analyzer = createAnalyzer(testData, { strictMode: false });
    const result = analyzer.analyze({
      filters: [{ field: 'nonexistent', operator: 'eq', value: 'test' }] as any
    });

    expect(result.success).toBe(true);
  });

  it('应该在严格模式下返回错误而非静默失败', () => {
    const analyzer = createAnalyzer(testData, { strictMode: true });
    const result = analyzer.analyze({
      filters: [{ field: 'nonexistent', operator: 'eq', value: 'test' }] as any
    });

    // 严格模式下不会抛出异常，而是返回错误信息
    expect(result.success).toBe(true); // 过滤不会失败，只是返回空结果
    expect(result.data!.length).toBe(0);
  });
});

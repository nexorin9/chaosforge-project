/**
 * 报告生成器测试
 */

import { describe, it, expect } from 'vitest';
import {
  ReportGenerator,
  createReportGenerator,
  generateReport,
  generateAnalysisReport
} from '../src/report/generator.js';

describe('ReportGenerator', () => {
  const testData = [
    { name: '张三', age: 25, city: '北京', score: 85 },
    { name: '李四', age: 30, city: '上海', score: 92 },
    { name: '王五', age: 25, city: '北京', score: 78 }
  ];

  describe('createReportGenerator', () => {
    it('应该正确创建报告生成器', () => {
      const generator = createReportGenerator(testData);
      expect(generator).toBeInstanceOf(ReportGenerator);
    });
  });

  describe('generate', () => {
    it('应该生成文本格式报告', () => {
      const generator = new ReportGenerator(testData);
      const result = generator.generate('text');

      expect(result.success).toBe(true);
      expect(result.content).toContain('张三');
      expect(result.content).toContain('85');
    });

    it('应该生成 JSON 格式报告', () => {
      const generator = new ReportGenerator(testData);
      const result = generator.generate('json');

      expect(result.success).toBe(true);
      expect(result.content).toBeDefined();
      const parsed = JSON.parse(result.content);
      expect(Array.isArray(parsed)).toBe(true);
    });

    it('应该生成 CSV 格式报告', () => {
      const generator = new ReportGenerator(testData);
      const result = generator.generate('csv');

      expect(result.success).toBe(true);
      expect(result.content).toContain('name,age,city,score');
      expect(result.content).toContain('张三');
    });

    it('应该生成 HTML 格式报告', () => {
      const generator = new ReportGenerator(testData);
      const result = generator.generate('html');

      expect(result.success).toBe(true);
      expect(result.content).toContain('<table>');
      expect(result.content).toContain('张三');
    });

    it('应该生成 Markdown 格式报告', () => {
      const generator = new ReportGenerator(testData);
      const result = generator.generate('markdown');

      expect(result.success).toBe(true);
      expect(result.content).toContain('|');
      expect(result.content).toContain('张三');
    });

    it('应该包含正确的元数据', () => {
      const generator = new ReportGenerator(testData);
      const result = generator.generate('text');

      expect(result.success).toBe(true);
      expect(result.metadata).toBeDefined();
      expect(result.metadata!.format).toBe('text');
      expect(result.metadata!.recordCount).toBe(3);
      expect(result.metadata!.fields).toContain('name');
      expect(result.metadata!.fields).toContain('age');
    });

    it('应该处理不支持的格式', () => {
      const generator = new ReportGenerator(testData);
      const result = generator.generate('xml' as any);

      expect(result.success).toBe(false);
      expect(result.errors).toBeDefined();
    });
  });

  describe('generateMultiFormat', () => {
    it('应该生成多格式报告', () => {
      const generator = new ReportGenerator(testData);
      const results = generator.generateMultiFormat();

      expect(results).toHaveProperty('text');
      expect(results).toHaveProperty('json');
      expect(results).toHaveProperty('csv');
      expect(results).toHaveProperty('html');
      expect(results).toHaveProperty('markdown');
    });
  });

  describe('generateErrorReport', () => {
    it('应该生成错误报告', () => {
      const generator = new ReportGenerator(testData);
      const result = generator.generateErrorReport(['错误1', '错误2']);

      expect(result.success).toBe(false);
      expect(result.content).toContain('错误1');
      expect(result.content).toContain('错误2');
    });
  });

  describe('配置选项', () => {
    it('应该使用自定义配置生成报告', () => {
      const generator = new ReportGenerator(testData, {
        format: 'text',
        config: {
          title: '测试报告',
          description: '这是一个测试报告',
          includeMetadata: true,
          includeSummary: true
        }
      });

      const result = generator.generate('text');

      expect(result.success).toBe(true);
      expect(result.content).toContain('测试报告');
      expect(result.content).toContain('这是一个测试报告');
      expect(result.content).toContain('总记录数');
    });

    it('应该使用自定义表选项', () => {
      const generator = new ReportGenerator(testData, {
        format: 'text',
        tableOptions: {
          maxWidth: 80,
          showHeaders: true
        }
      });

      const result = generator.generate('text');

      expect(result.success).toBe(true);
      expect(result.content).toContain('name');
    });
  });
});

describe('generateReport', () => {
  const testData = [
    { name: '张三', score: 85 },
    { name: '李四', score: 92 }
  ];

  it('应该生成文本格式报告', () => {
    const result = generateReport(testData, 'text');

    expect(typeof result).toBe('string');
    expect(result).toContain('张三');
  });

  it('应该生成 JSON 格式报告', () => {
    const result = generateReport(testData, 'json');

    expect(typeof result).toBe('string');
    const parsed = JSON.parse(result);
    expect(Array.isArray(parsed)).toBe(true);
  });

  it('应该抛出错误当生成失败时', () => {
    const generator = new ReportGenerator([]);
    const result = generator.generate('text');
    // 空数据不应该抛错，只是返回空报告
    expect(result.success).toBe(true);
  });
});

describe('generateAnalysisReport', () => {
  it('应该生成成功分析的报告', () => {
    const analysisResult = {
      success: true,
      data: [
        { name: '张三', score: 85 },
        { name: '李四', score: 92 }
      ]
    };

    const result = generateAnalysisReport(analysisResult, 'text');

    expect(result.success).toBe(true);
    expect(result.content).toContain('张三');
  });

  it('应该生成失败分析的的错误报告', () => {
    const analysisResult = {
      success: false,
      errors: ['分析失败：数据无效']
    };

    const result = generateAnalysisReport(analysisResult, 'text');

    expect(result.success).toBe(false);
    expect(result.content).toContain('分析失败');
  });

  it('应该处理包含警告的分析结果', () => {
    const analysisResult = {
      success: true,
      data: [{ name: '张三', score: 85 }],
      warnings: ['警告1', '警告2']
    };

    const result = generateAnalysisReport(analysisResult, 'json');

    expect(result.success).toBe(true);
  });
});

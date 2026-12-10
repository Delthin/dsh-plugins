import { z } from 'zod';
import { baseCard } from './shared.js';
import { chartDefaults, chartInputShape, chartSelection, describeChart, mergeChart, refineOrderedPoints, seriesArray, validateChart } from './chart.js';

export const definition = {
  schema: z.strictObject({
    ...baseCard, kind: z.literal('Trend'),
    series: seriesArray,
  }).superRefine(refineOrderedPoints),
  purpose: '区间、系列和趋势读数',
  example: {
    title: '指标趋势（示例）',
    series: [
      { id: 'accuracy', label: '准确率', unit: '%', points: [{ id: 'one', label: '第1轮', value: 60 }, { id: 'two', label: '第2轮', value: 70 }, { id: 'three', label: '第3轮', value: 78 }] },
      { id: 'baseline', label: '基线准确率', unit: '%', points: [{ id: 'one', label: '第1轮', value: 65 }, { id: 'two', label: '第2轮', value: 80 }, { id: 'three', label: '第3轮', value: 86 }] },
    ],
    submitLabel: '分析这段趋势',
  },
  rules: [
    'series 至少 1 项且 ID 唯一；所有系列必须共用同一组有序点 ID，点值须为有限数字。',
    '窗口 from≤to 且落在点范围内；选中系列为空时回退为全部系列。',
  ],
  inputShape: chartInputShape,
  draft: { defaults: chartDefaults },
  selection: chartSelection,
  merge: mergeChart,
  validate: validateChart,
  describe: describeChart,
};

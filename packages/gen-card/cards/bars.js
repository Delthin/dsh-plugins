import { z } from 'zod';
import { baseCard } from './shared.js';
import { chartDefaults, chartInputShape, chartSelection, describeChart, mergeChart, refineOrderedPoints, seriesArray, validateChart } from './chart.js';

export const definition = {
  schema: z.strictObject({
    ...baseCard, kind: z.literal('Bars'),
    series: seriesArray,
  }).superRefine(refineOrderedPoints),
  purpose: '零基线分类指标比较',
  example: {
    title: '指标对比（示例）',
    series: [
      { id: 'accuracy', label: '准确率', unit: '%', points: [{ id: 'a', label: '方法 A', value: 78 }, { id: 'b', label: '方法 B', value: 86 }] },
      { id: 'latency', label: '耗时', unit: '秒', points: [{ id: 'a', label: '方法 A', value: 1.2 }, { id: 'b', label: '方法 B', value: 2.6 }] },
    ],
    submitLabel: '对比选中项',
  },
  rules: [
    'series 至少 1 项且 ID 唯一；所有系列必须共用同一组有序点 ID，点值须为有限数字。',
    '柱形比较保持零基线；窗口 from≤to 且落在点范围内；选中系列为空时回退为全部系列。',
  ],
  inputShape: chartInputShape,
  draft: { defaults: chartDefaults },
  selection: chartSelection,
  merge: mergeChart,
  validate: validateChart,
  describe: describeChart,
};

import { z } from 'zod';
import { baseCard, column, id, item, label, list, unique } from './shared.js';
import { bullet, scoreFormat, withUnit } from './submission-common.js';

const criterion = z.strictObject({
  id, label, unit: label, direction: z.enum(['higher', 'lower']),
  min: z.number().finite(), max: z.number().finite(), weight: z.number().min(0).max(100),
}).refine(value => value.max > value.min);

export function weightedScores(card, weights = {}) {
  const total = card.criteria.reduce((sum, criterion) => sum + (weights[criterion.id] ?? criterion.weight), 0);
  return card.items.map(item => ({ id: item.id, title: item.title, score: total ? card.criteria.reduce((sum, criterion) => {
    const normalized = (item.metrics[criterion.id] - criterion.min) / (criterion.max - criterion.min);
    return sum + (criterion.direction === 'higher' ? normalized : 1 - normalized) * (weights[criterion.id] ?? criterion.weight) / total * 100;
  }, 0) : null }));
}

export const definition = {
  schema: z.strictObject({
    ...baseCard, kind: z.literal('Tradeoff'),
    items: z.array(item).min(1).max(30).refine(unique, 'Duplicate item ID'),
    criteria: z.array(criterion).min(1).max(10).refine(unique, 'Duplicate ID'),
    columns: z.array(column).max(20).refine(unique, 'Duplicate column ID').optional(),
  }).superRefine((card, ctx) => {
    const issue = (message, path = []) => ctx.addIssue({ code: 'custom', message, path });
    if (!card.criteria.some(criterion => criterion.weight > 0)) issue('At least one weight must be positive', ['criteria']);
    card.items.forEach((item, itemIndex) => card.criteria.forEach(criterion => {
      const value = item.metrics?.[criterion.id];
      if (typeof value !== 'number' || value < criterion.min || value > criterion.max) issue(`Item ${item.id} has missing or out-of-range metric ${criterion.id}`, ['items', itemIndex, 'metrics', criterion.id]);
    }));
  }),
  purpose: '按显式指标与权重取舍',
  example: {
    title: '方案权衡（示例）',
    columns: [{ id: 'latency', label: '平均延迟' }, { id: 'cost', label: '单次成本' }],
    criteria: [
      { id: 'quality', label: '质量分', unit: '分', direction: 'higher', min: 0, max: 100, weight: 70 },
      { id: 'speed', label: '速度分', unit: '分', direction: 'higher', min: 0, max: 100, weight: 30 },
    ],
    items: [
      { id: 'a', title: '方法 A', metrics: { quality: 86, speed: 80 }, attributes: { latency: '1.2秒', cost: '¥0.03' } },
      { id: 'b', title: '方法 B', metrics: { quality: 90, speed: 32 }, attributes: { latency: '2.6秒', cost: '¥0.05' } },
    ],
  },
  rules: [
    'items 与 criteria 均至少 1 项且 ID 唯一；每个 criterion 须给出 unit、direction、min<max 与 0–100 的 weight，且至少一个 weight 为正。',
    '每个 item 的 metrics 须覆盖全部 criteria 且数值落在对应区间内。',
    'columns 可选，用于对齐展示 item.attributes；提交时须恰好选中 1 个候选。',
  ],
  inputShape: {
    weights: z.record(id, z.number().min(0).max(100)).optional(),
  },
  // No draft.defaults for weights: keys stay sparse, and an absent key must merge as "untouched"
  // so the model's current default keeps applying instead of becoming a frozen explicit input.
  selection: card => card.items ?? [],
  // Keep weights sparse: only keys the user actually set and that still exist stay in the input.
  merge(card, input) {
    if (!input.weights) return { input };
    return { input: { ...input, weights: Object.fromEntries(Object.entries(input.weights).filter(([id]) => card.criteria.some(criterion => criterion.id === id))) } };
  },
  validate(card, input) {
    const errors = {};
    if (input.selected.length !== 1) errors.selection = 'choose';
    if (!card.criteria.some(criterion => (input.weights?.[criterion.id] ?? criterion.weight) > 0)) errors.weights = 'positiveWeight';
    if (Object.keys(input.weights ?? {}).some(id => !card.criteria.some(criterion => criterion.id === id))) errors.weights = 'invalidField';
    return errors;
  },
  describe(card, input, ctx) {
    const { zh, quoted, item, message, itemDetails, colon, aside } = ctx;
    const criteria = card.criteria.map(criterion => {
      const { id, label, min, max, unit, direction, weight } = criterion;
      const preference = direction === 'higher' ? (zh ? '越高越好' : 'higher is better') : (zh ? '越低越好' : 'lower is better');
      return bullet(label + colon + (input.weights?.[id] ?? weight) + aside(`${withUnit(`${min}–${max}`, unit, zh)}${zh ? '，' : ', '}${preference}`));
    });
    const scores = weightedScores(card, input.weights).map(({ title, score }) =>
      bullet(title + colon + (score === null ? '—' : scoreFormat.format(score))));
    return message(zh ? `我选${quoted(item.title)}。` : `I picked ${quoted(item.title)}.`, [
      ...itemDetails(item),
      '', zh ? '指标与权重：' : 'Criteria and weights:', ...criteria,
      '', zh ? '加权得分：' : 'Weighted scores:', ...scores,
    ], zh ? '请按这个选择和权重继续。' : 'Please continue based on this choice and weighting.');
  },
};

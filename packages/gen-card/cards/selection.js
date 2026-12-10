import { z } from 'zod';
import { baseCard, item, unique } from './shared.js';

export const definition = {
  schema: z.strictObject({
    ...baseCard, kind: z.literal('Selection'),
    items: z.array(item).min(1).max(30).refine(unique, 'Duplicate item ID'),
  }),
  purpose: '选择一个候选，可附表单',
  example: {
    title: '周末去哪玩',
    items: [{ id: 'lake', title: '湖边', description: '适合散步看景' }, { id: 'park', title: '公园' }, { id: 'museum', title: '博物馆' }],
    fields: [{ id: 'budget', label: '预算（元）', type: 'number', required: true, min: 0 }],
    submitLabel: '生成计划',
  },
  rules: [
    'items 至少 1 项且 ID 唯一；提交时须恰好选中 1 个未禁用候选。',
    '可附 fields 收集补充信息；select 字段必须提供 options。',
  ],
  selection: card => card.items ?? [],
  validate(card, input) {
    return input.selected.length !== 1 ? { selection: 'choose' } : {};
  },
  describe(card, input, ctx) {
    const { zh, quoted, item, message, itemDetails } = ctx;
    return message(zh ? `我选${quoted(item.title)}。` : `I picked ${quoted(item.title)}.`,
      itemDetails(item), zh ? '请按这个继续。' : 'Please continue with this.');
  },
};

import { z } from 'zod';
import { baseCard, column, item, unique } from './shared.js';
import { attributeSummary, bullet } from './submission-common.js';

export const definition = {
  schema: z.strictObject({
    ...baseCard, kind: z.literal('Comparison'),
    items: z.array(item).min(1).max(30).refine(unique, 'Duplicate item ID'),
    columns: z.array(column).min(1).max(20).refine(unique, 'Duplicate column ID'),
  }),
  purpose: '对齐属性后选择',
  example: {
    title: '方案对比',
    columns: [{ id: 'price', label: '月费' }, { id: 'memory', label: '内存' }],
    items: [
      { id: 'a', title: '方案 A', attributes: { price: '¥89', memory: '16 GB' } },
      { id: 'b', title: '方案 B', attributes: { price: '¥129', memory: '32 GB' } },
    ],
  },
  rules: [
    'items 与 columns 均至少 1 项且 ID 唯一；item.attributes 的键对应 columns 的 ID。',
    '提交时须恰好选中 1 个候选。',
  ],
  selection: card => card.items ?? [],
  validate(card, input) {
    return input.selected.length !== 1 ? { selection: 'choose' } : {};
  },
  describe(card, input, ctx) {
    const { zh, quoted, item, message, aside, sentenceEnd } = ctx;
    const summary = attributeSummary(item.attributes, card.columns, zh);
    const choice = quoted(item.title) + (summary ? aside(summary) : '') + sentenceEnd;
    return message((zh ? '我选' : 'I picked ') + choice, item.description?.trim() ? [bullet(item.description)] : [],
      zh ? '请按这个方案继续。' : 'Please continue with this option.');
  },
};

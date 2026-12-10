import { z } from 'zod';
import { baseCard, field, unique } from './shared.js';

export const definition = {
  schema: z.strictObject({
    ...baseCard, kind: z.literal('Form'),
    fields: z.array(field).min(1).max(20).refine(unique, 'Duplicate field ID'),
  }),
  purpose: '填写结构化信息',
  example: {
    title: '出行信息',
    fields: [
      { id: 'budget', label: '预算（元）', type: 'number', required: true, min: 0 },
      { id: 'date', label: '出发日期', type: 'date', required: true },
      { id: 'notes', label: '其他要求', type: 'textarea' },
    ],
  },
  rules: [
    'fields 至少 1 项且 ID 唯一；select 字段必须提供 options。',
    '必填字段提交时不能为空；number 字段须落在 min/max 内；date 字段须为有效的 YYYY-MM-DD。',
  ],
  describe(card, input, ctx) {
    const { zh, fields, message } = ctx;
    return fields.length
      ? message(zh ? '我填好了以下信息：' : 'here is what I filled in:', [], zh ? '请按这些信息继续。' : 'Please continue with these details.')
      : message(zh ? '暂时没填额外内容，请按默认继续。' : 'I left the optional fields blank. Please continue with defaults.');
  },
};

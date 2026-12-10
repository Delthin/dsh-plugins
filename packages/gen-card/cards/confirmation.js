import { z } from 'zod';
import { baseCard, label, text } from './shared.js';
import { bullet } from './submission-common.js';

export const definition = {
  schema: z.strictObject({
    ...baseCard, kind: z.literal('Confirmation'),
    target: label, impact: text.min(1),
  }),
  purpose: '明确操作对象与影响并显示回执',
  example: {
    title: '确认生成摘要',
    target: '当前选中的资料',
    impact: '根据选中内容整理一段摘要并直接发在对话里。',
    submitLabel: '开始生成',
  },
  rules: [
    'target 与 impact 必填且非空，须写明真实操作对象与影响。',
    '提交须用户勾选 acknowledged；卡片版本更新后旧勾选自动清除。',
    '提交只请求继续，不执行工具也不授予权限；结果用更高 revision 的 receipt 原位回报。',
  ],
  // A revision bump invalidates the previous acknowledgement; previousRevision is the stored
  // record's cardRevision, so an explicit changed value clears the checkbox.
  merge(card, input, { previousRevision } = {}) {
    if (previousRevision !== undefined && previousRevision !== card.revision) return { input: { ...input, acknowledged: false } };
    return { input };
  },
  validate(card, input) {
    return input.acknowledged ? {} : { confirmation: 'acknowledge' };
  },
  describe(card, input, ctx) {
    const { zh, body, aside, action, requestId } = ctx;
    const opening = (zh ? '我已确认，请继续' : 'I confirm and want to proceed') + (action ? aside(action) : '') + (zh ? '：' : ':');
    const receipt = zh ? `（回执编号：\`${requestId}\`）` : `(Receipt ID: \`${requestId}\`)`;
    return body(opening, [bullet((zh ? '操作对象：' : 'Target: ') + card.target), bullet((zh ? '影响：' : 'Impact: ') + card.impact)]) + '\n\n' + receipt;
  },
};

import { z } from 'zod';
import { baseCard, source, unique } from './shared.js';
import { bullet, sourceLink } from './submission-common.js';

export const definition = {
  schema: z.strictObject({
    ...baseCard, kind: z.literal('Sources'),
    sources: z.array(source).min(1).max(50).refine(unique, 'Duplicate ID'),
  }),
  purpose: '选择引用资料',
  example: {
    title: '挑选引用资料',
    sources: [{ id: 'source-a', title: '示例来源（请替换为真实资料）', url: 'https://example.org/', quote: '这里填写真实摘录。', locator: '第 1 节' }],
    submitLabel: '使用这些资料',
  },
  rules: [
    'sources 至少 1 项且 ID 唯一；url 须为真实 HTTPS 且不含凭据，quote 为真实摘录。',
    '可多选；未选中任何资料时提交会提示按现有信息继续。',
  ],
  selection: card => card.sources ?? [],
  describe(card, input, ctx) {
    const { zh, selected, item, message, aside } = ctx;
    if (!item) return message(zh ? '我没有选中资料，请先按现有信息继续。' : 'I didn’t select any sources. Please continue with what we have.');
    return message(zh ? '我选了这些资料：' : 'I picked these sources:',
      selected.map(source => {
        const meta = [source.author, source.year, source.locator].filter(value => value).join(' · ');
        return bullet(sourceLink(source) + (meta ? aside(meta) : ''));
      }), zh ? '请采用这些来源继续。' : 'Please use these sources.');
  },
};

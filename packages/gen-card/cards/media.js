import { z } from 'zod';
import { displayable, item, unique } from './shared.js';
import { attributeSummary, bullet } from './submission-common.js';

export const definition = {
  schema: displayable({
    kind: z.literal('Media'),
    items: z.array(item).min(1).max(30).refine(unique, 'Duplicate item ID'),
  }),
  purpose: '图文介绍或多选保留候选',
  example: {
    title: '挑几个想去的地方',
    items: [{
      id: 'lake', title: '湖边', description: '适合散步看景',
      image: 'https://upload.wikimedia.org/wikipedia/commons/a/a9/Example.jpg',
      imageAlt: 'Wikimedia example image', attributes: { price: '约 ¥200' },
    }],
    submitLabel: '按这些安排',
  },
  rules: [
    'items 至少 1 项且 ID 唯一；可多选保留，提交时至少选中 1 项。',
    'image 填当前会话的 attachmentId 或真实 HTTPS 图片链接；attributes 用于展示价格等补充信息。',
  ],
  selection: card => card.items ?? [],
  validate(card, input) {
    return input.selected.length ? {} : { selection: 'choose' };
  },
  describe(card, input, ctx) {
    const { zh, selected, message, aside } = ctx;
    return message(zh ? '我想保留这些选项：' : 'I’d like to keep these options:',
      selected.map(item => {
        const summary = attributeSummary(item.attributes, card.columns, zh);
        return bullet(item.title + (summary ? aside(summary) : '') + (item.description?.trim() ? ' — ' + item.description : ''));
      }), zh ? '请基于这些继续。' : 'Please continue based on these.');
  },
};

import { z } from 'zod';
import { displayable, image } from './shared.js';

export const definition = {
  schema: displayable({
    kind: z.literal('ImageCompare'),
    beforeImage: image, afterImage: image,
  }),
  purpose: '并排或叠加查看图片，可选择并保存版本',
  example: {
    title: '效果对比（示例，请替换实际图片）',
    beforeImage: { url: 'https://upload.wikimedia.org/wikipedia/commons/a/a9/Example.jpg', alt: 'Wikimedia example image', label: '调整前' },
    afterImage: { url: 'https://upload.wikimedia.org/wikipedia/commons/a/a9/Example.jpg', alt: 'Wikimedia example image', label: '调整后' },
    submitLabel: '采用选中版本',
  },
  rules: [
    'beforeImage 与 afterImage 必填，url 填当前会话的 attachmentId 或真实 HTTPS 图片链接；label 用于区分版本。',
    '可选版本固定为 before/after；提交时最多选中 1 个版本。',
  ],
  selection: card => [{ id: 'before', title: card.beforeImage.label }, { id: 'after', title: card.afterImage.label }],
  validate(card, input) {
    return input.selected.length > 1 ? { selection: 'invalidSelection' } : {};
  },
  describe(card, input, ctx) {
    const { zh, quoted, item, message } = ctx;
    if (!item) return message(zh ? '暂时没选定版本，请继续。' : 'I haven’t chosen a version yet. Please continue for now.');
    return message(zh ? `我选${quoted(item.title)}。` : `I picked ${quoted(item.title)}.`, [],
      zh ? '请按这个版本继续。' : 'Please go with this version.');
  },
};

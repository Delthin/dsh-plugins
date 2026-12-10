import { z } from 'zod';
import { baseCard, id, label, source, text, unique } from './shared.js';
import { bullet, indentLines, sourceLink } from './submission-common.js';

const claim = z.strictObject({ id, title: label, sourceIds: z.array(id).min(1).max(20), detail: text.optional(), attributes: z.record(id, text).optional() });

export const definition = {
  schema: z.strictObject({
    ...baseCard, kind: z.literal('Evidence'),
    claims: z.array(claim).min(1).max(30).refine(unique, 'Duplicate ID'),
    sources: z.array(source).min(1).max(50).refine(unique, 'Duplicate ID'),
  }).superRefine((card, ctx) => {
    const sourceIds = new Set(card.sources.map(source => source.id));
    card.claims.forEach((claim, claimIndex) => claim.sourceIds.forEach((sourceId, sourceIndex) => {
      if (!sourceIds.has(sourceId)) ctx.addIssue({ code: 'custom', message: `Claim ${claim.id} references unknown source ${sourceId}`, path: ['claims', claimIndex, 'sourceIds', sourceIndex] });
    }));
  }),
  purpose: '结论、证据与原文对应',
  example: {
    title: '结论与依据',
    claims: [{ id: 'claim-a', title: '这里填写有出处的结论', sourceIds: ['source-a'], detail: '简要说明证据怎么支撑这条结论。' }],
    sources: [{ id: 'source-a', title: '示例来源（请替换为真实资料）', url: 'https://example.org/', quote: '这里填写真实摘录。', locator: '第 1 节' }],
    submitLabel: '继续讨论选中项',
  },
  rules: [
    'claims 与 sources 均至少 1 项且 ID 唯一；每条结论至少引用 1 个来源。',
    'claim.sourceIds 必须指向存在的 source；来源链接须为真实 HTTPS，quote 为真实摘录。',
  ],
  selection: card => card.claims ?? [],
  describe(card, input, ctx) {
    const { zh, selected, item, message } = ctx;
    if (!item) return message(zh ? '我没有选中结论，请先按现有信息继续。' : 'I didn’t select any claims. Please continue with what we have.');
    return message(zh ? '我想继续讨论这些结论：' : 'I’d like to discuss these claims:',
      selected.flatMap(claim => {
        const links = claim.sourceIds.map(id => sourceLink(card.sources.find(source => source.id === id)));
        return [bullet(claim.title), ...(claim.detail?.trim() ? ['  ' + indentLines(claim.detail)] : []),
          '  ' + (zh ? '来源：' : 'Sources: ') + links.join(zh ? '、' : ', ')];
      }), zh ? '请围绕这些结论继续。' : 'Please continue with these claims.');
  },
};

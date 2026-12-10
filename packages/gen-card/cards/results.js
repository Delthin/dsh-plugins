import { z } from 'zod';
import { baseCard, row, unique } from './shared.js';
import { bullet } from './submission-common.js';
import { stageProgress } from './progress.js';

export const definition = {
  schema: z.strictObject({
    ...baseCard, kind: z.literal('Results'),
    rows: z.array(row).max(200).refine(unique, 'Duplicate ID'),
  }).superRefine((card, ctx) => {
    card.rows.forEach((row, rowIndex) => {
      if (!row.title || !row.status && !row.callId) ctx.addIssue({ code: 'custom', message: `Result ${row.id} needs a title and status or real tool call ID`, path: ['rows', rowIndex] });
    });
  }),
  purpose: '批量结果筛选与处理',
  example: {
    title: '处理结果（示例）',
    rows: [
      { id: 'a', title: '资料 A', status: 'success', detail: '格式检查通过' },
      { id: 'b', title: '资料 B', status: 'error', detail: '第 4 页表格需要人工核对' },
    ],
    submitLabel: '处理选中项',
  },
  rules: [
    'rows ID 唯一，可为空数组；每行须有 title 且给出 status 或真实 callId。',
    '带 callId 的行按真实调用结果修正状态：调用返回不等于业务成功，调用失败记为 error，未返回记为 pending。',
  ],
  selection: card => card.rows ?? [],
  // Match the Results UI: a returned call does not establish the row's business status.
  submissionCard(card, activity) {
    if (!card.rows.some(row => row.callId)) return card;
    const rows = card.rows.map(row => {
      if (!row.callId) return row;
      const { status } = stageProgress({ callIds: [row.callId] }, activity);
      return { ...row, status: status === 'success' ? row.status : status === 'error' ? 'error' : 'pending' };
    });
    return { ...card, rows };
  },
  describe(card, input, ctx) {
    const { zh, selected, item, message, aside } = ctx;
    if (!item) return message(zh ? '这次没有选中具体结果，请按现有情况继续。' : 'I didn’t select any results. Please continue with what you have.');
    const labels = zh
      ? { success: '成功', error: '需处理', pending: '待确认' }
      : { success: 'success', error: 'needs attention', pending: 'unconfirmed' };
    return message(zh ? '我选了这些结果：' : 'I selected these results:',
      selected.map(row => bullet(row.title + aside(labels[row.status ?? 'pending']) + (row.detail?.trim() ? ' — ' + row.detail : ''))),
      zh ? '请处理这些选中项。' : 'Please handle these selected items.');
  },
};

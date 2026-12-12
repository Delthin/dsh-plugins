import { z } from 'zod';
import { displayable, id, label, text, unique } from './shared.js';
import { bullet } from './submission-common.js';

export function stageProgress(stage, activity = {}) {
  const calls = stage.callIds.map(id => Object.hasOwn(activity, id) ? activity[id] : undefined);
  const completed = calls.filter(call => call && call.status !== 'running').length;
  const status = calls.some(call => call?.status === 'error') ? 'error' : calls.length && completed === calls.length ? 'success' : calls.some(Boolean) ? 'running' : 'pending';
  return { total: calls.length, completed, status, calls: calls.filter(Boolean) };
}
export const activitySchema = z.record(z.string(), z.strictObject({ id: z.string(), name: z.string(), status: z.enum(['running', 'success', 'error']), detail: z.string(), seq: z.number().int() }));
export function foldActivity(state, event) {
  if (event.type === 'tool/call') return { ...state, [event.data.callId]: { id: event.data.callId, name: event.data.name, status: 'running', detail: '', seq: event.seq } };
  if (event.type !== 'tool/result') return state;
  const message = event.data.message;
  const previous = state[message.toolCallId];
  if (!previous) return state;
  const detail = message.content.filter(block => block.type === 'text').map(block => block.text).join('\n').slice(0, 2000);
  return { ...state, [message.toolCallId]: { ...previous, status: message.isError || event.data.error ? 'error' : 'success', detail, seq: event.seq } };
}

const stage = z.strictObject({ id, title: label, callIds: z.array(z.string().min(1).max(200)).max(100), description: text.optional() });

export const definition = {
  schema: displayable({
    kind: z.literal('Progress'),
    stages: z.array(stage).min(1).max(20).refine(unique, 'Duplicate ID'),
  }).superRefine((card, ctx) => {
    if ((card.fields?.length || card.mode === 'interactive') && !card.submitLabel) ctx.addIssue({ code: 'custom', message: 'Interactive progress requires an explicit submitLabel', path: ['submitLabel'] });
  }),
  purpose: '真实工具调用进度',
  example: {
    title: '执行进度',
    stages: [{ id: 'check', title: '检查资料', callIds: ['replace-with-call-id-from-gen-card-read'], description: '请先调 gen_card_read 获取真实调用 ID 再替换。' }],
  },
  rules: [
    'stages 至少 1 项且 ID 唯一；callIds 必须来自 gen_card_read 返回的真实调用 ID，不得编造。',
    '进度只反映调用的运行/返回/失败，不代表业务成功，也不猜测完成时间。',
    '不带 submitLabel 的 Progress 只读；附带 fields 时必须显式给出 submitLabel。',
  ],
  readOnly: card => !card.submitLabel,
  readData(card, input, activity) {
    return { progress: card.stages.map(stage => ({ id: stage.id, ...stageProgress(stage, activity) })) };
  },
  describe(card, input, ctx) {
    const { zh, message, colon, aside, progress } = ctx;
    const labels = zh
      ? { success: '调用已返回', error: '调用失败', running: '调用中', pending: '等待调用' }
      : { success: 'calls returned', error: 'call failed', running: 'running', pending: 'waiting' };
    const stages = card.stages.map(stage => {
      const { status, completed, total } = progress.find(entry => entry.id === stage.id) ?? stageProgress(stage);
      return bullet(stage.title + colon + labels[status] + (total > 0 ? aside(`${completed}/${total}`) : ''));
    });
    return message(zh ? '目前的进度如下：' : 'here’s the current progress:', stages,
      zh ? '请基于当前进度继续。' : 'Please continue from here.');
  },
};

import { z } from 'zod';
import { displayable, id, minutes, clock, planItem, unique } from './shared.js';
import { bullet } from './submission-common.js';

function overlapIndex(entries) {
  let end = 0;
  return entries.findIndex(entry => {
    const start = minutes(entry.start);
    const overlaps = start < end;
    end = start + entry.duration;
    return overlaps || end > 1440;
  });
}

export const definition = {
  schema: displayable({
    kind: z.literal('Plan'),
    entries: z.array(planItem).min(1).max(40).refine(unique, 'Duplicate plan ID'),
  }).superRefine((card, ctx) => {
    if (card.mode !== 'display') return;
    const index = overlapIndex(card.entries);
    if (index >= 0) ctx.addIssue({ code: 'custom', path: ['entries', index], message: 'Schedule must be ordered, non-overlapping and within one day' });
  }),
  purpose: '按时间查看日程或编辑并确认安排',
  example: {
    title: '上午安排',
    entries: [
      { id: 'read', title: '阅读', start: '09:00', duration: 60 },
      { id: 'review', title: '整理资料', start: '10:00', duration: 45 },
      { id: 'discuss', title: '讨论', start: '10:45', duration: 30 },
    ],
    submitLabel: '就按这样',
  },
  rules: [
    'entries 至少 1 项且 ID 唯一；start 为 HH:MM，duration 为 1–1440 的整数分钟。',
    '同一天内条目按开始时间排序不得重叠，且结束时间不得超出 24:00。',
    '用户新增条目 ID 以 user- 开头；已确认条目在模型更新时保留原时间与内容。',
    '更新卡片时保留稳定条目 ID，仅在有意替换未确认条目时使用新 ID。',
  ],
  inputShape: {
    planOrder: z.array(id).max(40).refine(values => new Set(values).size === values.length, 'Duplicate plan order ID').optional(),
  },
  draft: { keyed: ['entries'], sets: ['edited'] },
  // Confirmed and user-added entries survive model replacement; untouched model entries follow the
  // model's current time. Without an explicit user order, display by the merged entries' actual start
  // times so a confirmed entry keeping an older time lands in its real slot instead of faking an overlap.
  merge(card, input) {
    const byId = new Map(input.entries.map(entry => [entry.id, entry]));
    const model = new Map((card.entries ?? []).map(entry => [entry.id, entry]));
    const kept = input.entries.filter(entry => model.has(entry.id) || entry.confirmed || entry.id.startsWith('user-'))
      .map(entry => entry.confirmed || input.edited.includes(entry.id) || !model.has(entry.id) ? entry : model.get(entry.id));
    const mergedById = new Map(kept.map(entry => [entry.id, entry]));
    for (const entry of card.entries ?? []) if (!byId.has(entry.id)) mergedById.set(entry.id, entry);
    const insertByTime = (list, entry) => {
      const index = list.findIndex(item => minutes(item.start) > minutes(entry.start));
      index === -1 ? list.push(entry) : list.splice(index, 0, entry);
    };
    let entries;
    if (input.planOrder?.length) {
      const seen = new Set();
      entries = [];
      for (const id of input.planOrder) if (mergedById.has(id) && !seen.has(id)) { seen.add(id); entries.push(mergedById.get(id)); }
      const rest = [...mergedById.values()].filter(entry => !seen.has(entry.id)).sort((a, b) => minutes(a.start) - minutes(b.start));
      for (const entry of rest) insertByTime(entries, entry);
    } else {
      entries = [...mergedById.values()].sort((a, b) => minutes(a.start) - minutes(b.start));
    }
    const keptEntries = new Set(entries.map(entry => entry.id));
    const removedEntries = input.entries.filter(entry => input.edited.includes(entry.id) && !keptEntries.has(entry.id)).map(entry => entry.title);
    const nextInput = { ...input, entries, edited: input.edited.filter(key => keptEntries.has(key)) };
    if (input.planOrder) nextInput.planOrder = [...new Set(input.planOrder)].filter(id => keptEntries.has(id));
    return { input: nextInput, removedEntries };
  },
  validate(card, input) {
    const errors = {};
    if (!input.entries.length) errors.plan = 'required';
    if (overlapIndex(input.entries) >= 0) errors.plan = 'overlap';
    return errors;
  },
  describe(card, input, ctx) {
    const { zh, message, aside } = ctx;
    const modelEntryIds = new Set((card.entries ?? []).map(entry => entry.id));
    return message(zh ? '我的安排如下：' : 'here’s my schedule:', input.entries.map(entry => {
      const added = !modelEntryIds.has(entry.id);
      const tags = [
        entry.confirmed && (zh ? '已确认' : 'confirmed'),
        added && (zh ? '新增' : 'added'),
        !added && input.edited.includes(entry.id) && (zh ? '已修改' : 'edited'),
      ].filter(Boolean);
      const end = clock(minutes(entry.start) + entry.duration);
      const duration = zh ? `（${entry.duration}分钟）` : ` (${entry.duration} min) `;
      return bullet(`${entry.start}–${end}${duration}${entry.title}${tags.length ? aside(tags.join(zh ? '、' : ', ')) : ''}`);
    }), zh ? '请按这份安排继续。' : 'Please continue with this schedule.');
  },
};

import { z } from 'zod';
import { baseCard, hierarchyError, id, label, list, node, unique } from './shared.js';
import { indentLines } from './submission-common.js';

export function effectiveTasks(card, input) {
  const removed = new Set(input.removedTasks ?? []);
  const tasks = card.tasks ?? [];
  let changed = true;
  while (changed) { changed = false; for (const task of tasks) if (task.parentId && removed.has(task.parentId) && !removed.has(task.id)) { removed.add(task.id); changed = true; } }
  return [...tasks.filter(task => !removed.has(task.id)), ...(input.addedTasks ?? [])];
}
export function taskLeaves(tasks, rootId) {
  const children = tasks.filter(task => task.parentId === rootId);
  return children.length ? children.flatMap(child => taskLeaves(tasks, child.id)) : [rootId];
}
export function toggleTask(tasks, checked, rootId, value) {
  const next = new Set(checked); for (const id of taskLeaves(tasks, rootId)) value ? next.add(id) : next.delete(id); return [...next];
}
export function checklistProgress(tasks, checked) {
  const selected = new Set(checked);
  const roots = tasks.filter(task => !task.parentId);
  return { total: roots.length, completed: roots.filter(task => taskLeaves(tasks, task.id).every(id => selected.has(id))).length };
}

const addedTask = z.strictObject({ id: z.string().regex(/^user-[a-zA-Z0-9_-]+$/).max(80), title: label });

export const definition = {
  schema: z.strictObject({
    ...baseCard, kind: z.literal('Checklist'),
    tasks: z.array(node).max(100).refine(unique, 'Duplicate ID'),
  }).superRefine((card, ctx) => {
    const error = hierarchyError(card.tasks);
    if (error) ctx.addIssue({ code: 'custom', message: error.message, path: ['tasks', error.index, 'parentId'] });
  }),
  purpose: '父子勾选与顶层事项进度',
  example: {
    title: '准备清单',
    tasks: [
      { id: 'collect', title: '整理资料' },
      { id: 'sources', title: '收集参考文献', parentId: 'collect' },
      { id: 'sort', title: '归类笔记', parentId: 'collect' },
      { id: 'check', title: '核对数据' },
      { id: 'summary', title: '准备摘要' },
    ],
    submitLabel: '同步进度',
  },
  rules: [
    'tasks ID 唯一；parentId 必须指向存在的任务且不得成环；tasks 可为空数组。',
    '勾选只作用于叶任务；勾选父任务会展开到其全部叶任务，模型新增子项后旧父级勾选会给出失效提示。',
    '用户新增任务 ID 须匹配 user- 前缀；移除父任务会连带移除其子任务。',
  ],
  inputShape: {
    checked: z.array(id).max(200).optional(),
    addedTasks: list(addedTask, 100).optional(),
    removedTasks: z.array(id).max(100).optional(),
  },
  draft: { keyed: ['addedTasks'], sets: ['checked', 'removedTasks'] },
  merge(card, input) {
    const removedChecks = [];
    const valid = new Set((card.tasks ?? []).map(task => task.id));
    const next = { ...input, removedTasks: (input.removedTasks ?? []).filter(id => valid.has(id)) };
    const leaves = new Set(effectiveTasks(card, next).filter(task => !effectiveTasks(card, next).some(child => child.parentId === task.id)).map(task => task.id));
    for (const id of input.checked ?? []) if (!leaves.has(id)) {
      const task = (card.tasks ?? []).find(task => task.id === id);
      removedChecks.push({ id, title: task?.title, reason: task ? 'expanded' : 'removed' });
    }
    next.checked = (input.checked ?? []).filter(id => leaves.has(id));
    return { input: next, removedChecks };
  },
  validate(card, input) {
    const tasks = effectiveTasks(card, input);
    if (!unique(tasks) || hierarchyError(tasks) || (input.checked ?? []).some(id => !tasks.some(task => task.id === id))) return { checklist: 'invalidInput' };
    return {};
  },
  describe(card, input, ctx) {
    const { zh, message, aside, fields } = ctx;
    const tasks = effectiveTasks(card, input);
    const checked = new Set(input.checked ?? []);
    const added = new Set((input.addedTasks ?? []).map(task => task.id));
    const { completed, total } = checklistProgress(tasks, input.checked ?? []);
    function renderTasks(parentId, depth = 0) {
      const indent = '  '.repeat(depth);
      return tasks.filter(task => task.parentId === parentId).flatMap(task => {
        const done = taskLeaves(tasks, task.id).every(id => checked.has(id));
        const title = task.title + (added.has(task.id) ? aside(zh ? '新增' : 'added') : '');
        return [`${indent}- [${done ? 'x' : ' '}] ${indentLines(title, indent + '  ')}`, ...renderTasks(task.id, depth + 1)];
      });
    }
    const removed = new Set(input.removedTasks ?? []);
    const titles = card.tasks.filter(task => removed.has(task.id)).map(task => task.title);
    const lines = renderTasks(undefined);
    if (titles.length) lines.push('', (zh ? '已移除：' : 'Removed: ') + titles.join(zh ? '、' : ', '));
    if (fields.length && titles.length) lines.push('');
    return message(zh ? `目前完成了 ${completed}/${total}：` : `progress is ${completed}/${total}:`,
      lines, zh ? '请结合当前进度继续。' : 'Please continue from this checklist.');
  },
};

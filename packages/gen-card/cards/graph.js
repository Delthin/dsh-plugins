import { z } from 'zod';
import { baseCard, id, label, node, unique } from './shared.js';
import { bullet } from './submission-common.js';

// Graph and Tree share the single-node submission wording.
export function describeNodeCard(card, input, ctx) {
  const { zh, quoted, item, message, itemDetails } = ctx;
  if (!item) return message(zh ? '暂时没选定节点，请继续。' : 'I haven’t picked a node yet. Please continue for now.');
  return message(zh ? `我选了${quoted(item.title)}这个节点。` : `I selected the ${quoted(item.title)} node.`,
    [...(item.path ? [bullet((zh ? '路径：' : 'Path: ') + item.path)] : []), ...itemDetails(item)],
    zh ? '请围绕这个节点继续。' : 'Please continue with this node.');
}

export const definition = {
  schema: z.strictObject({
    ...baseCard, kind: z.literal('Graph'),
    nodes: z.array(node).min(1).max(80).refine(unique, 'Duplicate ID'),
    edges: z.array(z.strictObject({ from: id, to: id, label: label.optional() })).max(160),
  }).superRefine((card, ctx) => {
    const nodes = new Set(card.nodes.map(node => node.id));
    card.edges.forEach((edge, edgeIndex) => {
      for (const end of ['from', 'to']) if (!nodes.has(edge[end])) ctx.addIssue({ code: 'custom', message: `Edge references unknown node ${edge[end]}`, path: ['edges', edgeIndex, end] });
    });
  }),
  purpose: '关系图、节点和代码位置',
  example: {
    title: '调用关系（示例）',
    nodes: [
      { id: 'entry', title: '请求入口', description: '接收输入' },
      { id: 'client', title: 'API 客户端', attributes: { timeout: '5000 ms', retries: '2次' } },
      { id: 'remote', title: '远程服务', description: '返回结果' },
    ],
    edges: [{ from: 'entry', to: 'client', label: '调用' }, { from: 'client', to: 'remote', label: '请求' }],
  },
  rules: [
    'nodes 至少 1 项且 ID 唯一；edges 的 from/to 必须指向存在的节点，edges 可为空数组。',
    '节点可带 path 指向真实文件；提交时最多选中 1 个节点。',
  ],
  selection: card => card.nodes ?? [],
  validate(card, input) {
    return input.selected.length > 1 ? { selection: 'invalidSelection' } : {};
  },
  describe: describeNodeCard,
};

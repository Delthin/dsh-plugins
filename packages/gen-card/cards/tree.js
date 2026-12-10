import { z } from 'zod';
import { baseCard, hierarchyError, node, unique } from './shared.js';
import { describeNodeCard } from './graph.js';

export const definition = {
  schema: z.strictObject({
    ...baseCard, kind: z.literal('Tree'),
    nodes: z.array(node).min(1).max(80).refine(unique, 'Duplicate ID'),
  }).superRefine((card, ctx) => {
    const error = hierarchyError(card.nodes);
    if (error) ctx.addIssue({ code: 'custom', message: error.message, path: ['nodes', error.index, 'parentId'] });
  }),
  purpose: '层级浏览与文件详情',
  example: {
    title: '文档目录（示例）',
    nodes: [
      { id: 'root', title: '文档', description: '示例结构' },
      { id: 'guide', title: '使用指南', parentId: 'root', path: 'README.md' },
    ],
  },
  rules: [
    'nodes 至少 1 项且 ID 唯一；parentId 必须指向存在的节点且不得成环。',
    '节点可带 path 指向真实文件；提交时最多选中 1 个节点。',
  ],
  selection: card => card.nodes ?? [],
  validate(card, input) {
    return input.selected.length > 1 ? { selection: 'invalidSelection' } : {};
  },
  describe: describeNodeCard,
};

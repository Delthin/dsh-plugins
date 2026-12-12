import { z } from 'zod';
import { commandsFor } from './core.js';
import { KINDS, DISPLAY_KINDS, getDefinition } from './registry.js';

export function exampleCard(kind) {
  const definition = getDefinition(kind);
  return { id: `example-${kind.toLowerCase()}`, kind, revision: 1, ...definition.example };
}
function overview(kind) {
  const definition = getDefinition(kind);
  const modes = [];
  if (DISPLAY_KINDS.includes(kind)) modes.push('display');
  if (definition.describe) modes.push('interactive');
  return { kind, purpose: definition.purpose, modes };
}
export function cardSpecification(kind) {
  if (!kind) return { catalog: KINDS.map(overview) };
  const definition = getDefinition(kind);
  const notes = [];
  if (DISPLAY_KINDS.includes(kind)) notes.push(definition.describe
    ? '仅供阅读时给 card 添加 mode: "display"，删除 fields、submitLabel 和 receipt，标题直接写内容。选择和提交要求只适用于交互用法；交互时可省略 mode。'
    : '纯展示卡，直接给出内容，不提供填写和提交。列表中的 id 必须唯一。');
  return {
    ...overview(kind),
    // The wire document excludes Zod's non-enumerable Standard Schema adapter.
    schema: JSON.parse(JSON.stringify(z.toJSONSchema(definition.schema))),
    notes: ['示例数据仅展示结构，实际生成时须替换为真实核实的内容。更新原卡片时保留卡片及条目 ID 并提高 revision。ID 避开 JavaScript 原型名称；来源链接使用无凭据的真实 HTTPS URL。图片可直接用 gen_card_read() 的 images 中完整的 attachmentId（含 sha256:），不可填写本地路径。卡片不执行脚本，也不替代宿主工具授权。', ...notes, ...(definition.rules ?? [])].join(' '),
    example: '```gen-card\n' + commandsFor(exampleCard(kind)).map(command => JSON.stringify(command)).join('\n') + '\n```',
  };
}

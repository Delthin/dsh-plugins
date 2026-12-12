import { recordSchema, projectionSchema, foldCards } from './core.js';
import { createCardService } from './service.js';
import { instructions } from './prompt.js';
import { activitySchema, foldActivity } from './cards/helpers.js';
import { cardSpecification } from './catalog.js';
import { imageProjection, listImages } from './cards/attachments.js';

export const name = 'gen-card';
export const inject = ['storageDomain', 'sessionProjections', 'sessionController', 'commands', 'systemPrompt', 'tools'];

export async function apply(ctx) {
  const domain = await ctx.storageDomain.open({ name: 'delthin_gen_card', version: 1, layout: 'per-record', tables: { drafts: { valueSchema: recordSchema } } });
  let service;
  ctx.effect(() => async () => { await service?.drain(); await domain.close(); });
  const images = await ctx.sessionProjections.register(imageProjection);
  const projection = await ctx.sessionProjections.register({
    key: 'delthinGenCard', stateVersion: 2, stateSchema: projectionSchema,
    init: () => ({}), apply: foldCards,
    wire: { summary: false, viewSchema: projectionSchema, view: state => state },
  });
  const activity = await ctx.sessionProjections.register({ key: 'delthinGenCardActivity', stateVersion: 1, stateSchema: activitySchema, init: () => ({}), apply: foldActivity, wire: { summary: false, viewSchema: activitySchema, view: state => state } });
  service = createCardService({ table: domain.table('drafts'), projection, activity, prompt: (request, signal) => ctx.sessionController.prompt(request, signal) });
  ctx.effect(() => ctx.commands.register({
    name: 'gen-card', description: 'Read, save or submit a conversation card.', recordInput: false,
    input: { hint: 'GenCard action JSON' },
    async handler({ agent, rawInput, signal }) {
      try {
        if (rawInput.length > 1024 * 1024) throw new Error('cardTooLarge');
        return { kind: 'success', text: JSON.stringify(await service.operate(agent, JSON.parse(rawInput), signal)) };
      } catch (error) {
        const known = ['cardUnavailable', 'cardChanged', 'draftChanged', 'invalidInput', 'pendingSubmission', 'cardTooLarge', 'readOnlyCard'];
        return { kind: 'error', text: known.includes(error.message) ? error.message : 'requestFailed' };
      }
    },
  }));
  ctx.effect(() => ctx.systemPrompt.section({ name: 'delthin-gen-card', order: 85, text: instructions }));
  ctx.effect(() => ctx.tools.register({
    name: 'gen_card_read', description: '读取当前会话的卡片状态、用户输入和提交记录；不传 cardId 时列出卡片、近期工具调用和当前会话的图片附件。',
    parameters: { type: 'object', properties: { cardId: { type: 'string', description: '卡片 ID；省略时返回卡片列表、Progress 可用的工具调用 ID 和可直接配图的 images。' } }, required: [], additionalProperties: false },
    output: { schema: { type: 'object', additionalProperties: true }, render: (_args, value) => [{ type: 'text', text: JSON.stringify(value) }] },
    async execute(args, execution) {
      if (!execution.agent) throw new Error('Session required');
      const result = await service.operate(execution.agent, { action: 'read', ...(args.cardId ? { cardId: args.cardId } : {}) }, execution.signal);
      if (args.cardId) return result;
      return { ...result, images: listImages(images.stateOf(execution.agent.session)) };
    },
  }));
  ctx.effect(() => ctx.tools.register({
    name: 'gen_card_schema', description: '查看 GenCard 支持的组件列表，或获取指定组件的字段规范与示例。',
    parameters: { type: 'object', properties: { kind: { type: 'string', description: '组件类型；省略时返回全部类型目录。' } }, additionalProperties: false },
    output: { schema: { type: 'object', additionalProperties: true }, render: (_args, value) => [{ type: 'text', text: JSON.stringify(value) }] },
    execute: args => cardSpecification(args.kind),
  }));

}

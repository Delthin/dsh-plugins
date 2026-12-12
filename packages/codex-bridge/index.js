import { createCatalog, createTurns, chooseWork, adaptRequest } from './bridge.js';
import { registerMedia, output } from './media.js';
import Schema from '@deepseek-ai/schemastery';
import { z } from 'zod';
import { createFastTransport } from './transport.js';
import { createTierState, readRoleTier } from './state.js';
import { configuredRoute, assertFastProvider } from './config.js';

export const name = 'fast';
export const inject = ['llm', 'storageDomain', 'sessionController', 'connection', 'commands'];
export const Config = Schema.object({
  provider: Schema.string().default(''),
  sourceURL: Schema.string().default(''),
  targetURL: Schema.string().default(''),
  roleRunsPath: Schema.string(),
  catalogURL: Schema.string(),
  catalogKeyEnv: Schema.string(),
});

export async function apply(ctx, config = {}) {
  const route = configuredRoute(config);
  let catalog = createCatalog(ctx, config);
  const domain = await ctx.storageDomain.open({
    name: 'dsh_fast', version: 1,
    tables: { sessions: { valueSchema: z.object({ fast: z.boolean(), work: z.object({ model: z.string(), mode: z.enum(['ultra','persistent']), seconds: z.number().int().positive().max(86400).optional() }).optional() }) } },
  });
  ctx.effect(() => () => domain.close());
  let roleRunsPath = config.roleRunsPath;
  const state = createTierState(domain.table('sessions'), id => {
    const roles = ctx.get?.('roleTiers');
    return roles ? roles.get(id) : readRoleTier(roleRunsPath, id);
  });
  // Ephemeral routing receipts contain no prompts, headers, or credentials.
  const deliveries = new Map();
  const transports = new Set();
  async function routing(route) {
    const transport = route ? await createFastTransport({ sourceURL: route.sourceURL, targetURL: route.targetURL,
      onForward(receipt) {
        if (!receipt.sessionId) return;
        const previous = deliveries.get(receipt.sessionId);
        deliveries.delete(receipt.sessionId);
        deliveries.set(receipt.sessionId, { ...receipt, count: (previous?.count ?? 0) + 1, at: new Date().toISOString() });
        if (deliveries.size > 1000) deliveries.delete(deliveries.keys().next().value);
      },
    }) : undefined;
    if (transport) transports.add(transport);
    return { route, transport, active: 0, retired: false };
  }
  async function close(value) {
    if (!value.transport) return;
    await value.transport.close();
    transports.delete(value.transport);
  }
  let current = await routing(route), updates = Promise.resolve(), disposed = false;
  ctx.effect(() => async () => {
    disposed = true;
    await updates;
    await Promise.all([...transports].map(transport => transport.close()));
  });
  ctx.on('internal/update', candidate => {
    const nextRoute = configuredRoute(candidate);
    const nextCatalog = createCatalog(ctx, candidate);
    const update = updates.then(async () => {
      if (disposed) return;
      if (JSON.stringify(nextRoute) !== JSON.stringify(current.route)) {
        const next = await routing(nextRoute), previous = current;
        current = next;
        previous.retired = true;
        if (!previous.active) await close(previous);
      }
      catalog = nextCatalog;
      roleRunsPath = candidate.roleRunsPath;
    });
    updates = update.catch(() => {});
    return update;
  });
  async function setTier(sessionId, value) {
    if (!current.route && value !== false) {
      // Resolve unconfigured toggles to an explicit off write so concurrent
      // toggles can never re-enable a persisted Fast session.
      if (value === 'toggle' && (await state.get(sessionId)).fast) return state.set(sessionId, false);
      assertFastProvider(current.route);
    }
    return state.set(sessionId, value);
  }

  const turns = createTurns(ctx);
  const media = ctx.inject && registerMedia(ctx, () => current.route);
  ctx.inject?.(['tools'], scope => {
    scope.effect(() => scope.tools.register({
      name: 'codex_clock', description: 'Check current time and remaining time in this Persistent turn.',
      parameters: { type: 'object', properties: {}, additionalProperties: false }, output,
      async execute(_args, exec) {
        const deadline = turns.deadline(exec.agent?.id);
        return { now: new Date().toISOString(), ...(deadline && { deadline: new Date(deadline).toISOString(), remainingSeconds: Math.max(0, Math.ceil((deadline - Date.now()) / 1000)) }) };
      },
    }));
  });

  ctx.on('llm/stream', async function* (options, next) {
    const selected = current;
    selected.active++;
    try {
      const tier = options.sessionId ? await state.get(options.sessionId) : { fast: false };
      if (tier.fast) assertFastProvider(selected.route, options.provider);
      const matched = options.sessionId && selected.route && options.provider === selected.route.provider;
      const conversation = matched && !options.purpose;
      const clips = matched && (!options.purpose || options.purpose === 'compaction') && media?.(options);
      let turn;
      if (conversation && tier.work && tier.work.model === options.model) {
        const entry = (await catalog?.())?.get(options.model);
        const work = chooseWork(options.model, tier.work.mode, tier.work.seconds, entry);
        options.signal?.throwIfAborted();
        turn = turns.prepare(options.sessionId, work, entry);
      } else if (options.sessionId && !options.purpose) turns.clear(options.sessionId);
      if (!tier.fast && !turn && !clips) { yield* next(); return; }
      yield* selected.transport.wrap(next, { sessionId: options.sessionId, fast: tier.fast,
        adapt: turn || clips ? body => adaptRequest(body, options.model, turn, clips) : undefined,
      });
    } finally {
      selected.active--;
      if (selected.retired && !selected.active) await close(selected);
    }
  });

  async function assertSession(sessionId) {
    if (typeof sessionId !== 'string' || !sessionId || sessionId.length > 200) throw new Error('缺少有效 sessionId');
    const controller = ctx.sessionController;
    if (typeof controller.inspect === 'function') await controller.inspect(sessionId);
    else await controller.state({ sessionId }, new AbortController().signal);
  }
  // Same mutation for the model picker and /fast. No parent-session inheritance.
  ctx.effect(() => ctx.commands.register({
    name: 'fast', description: '切换当前会话标准 / Fast 档位（角色使用启动时的固定档位）',
    input: { hint: 'on | off | toggle | status' },
    async handler({ agent, rawInput }) {
      try {
        const action = rawInput.trim().toLowerCase() || 'toggle';
        if (!['on', 'off', 'toggle', 'status'].includes(action)) throw new Error('用法：/fast on | off | toggle | status');
        const value = action === 'status' ? await state.get(agent.id) : await setTier(agent.id, action === 'toggle' ? action : action === 'on');
        return { kind: 'success', text: `${value.fast ? 'Fast' : '标准'}${value.locked ? '（角色固定）' : '（当前会话）'}${current.route ? '' : '；Fast 尚未配置'}` };
      } catch (error) { return { kind: 'error', text: error.message }; }
    },
  }));
  ctx.effect(() => ctx.connection.fetch.register({
    path: '/api/fast', methods: ['POST'], requestBody: 'buffered',
    async fetch(request) {
      const reply = (body, status = 200) => Response.json(body, { status, headers: { 'cache-control': 'no-store' } });
      // Connection authenticates and admits owner peers before exact Fetch routes.
      try {
        const text = await request.text();
        if (text.length > 4096) throw new Error('请求过大');
        const body = JSON.parse(text);
        await assertSession(body.sessionId);
        if (body.action === 'get') {
          const info = { ...await state.get(body.sessionId), configured: Boolean(current.route), provider: current.route?.provider ?? '', lastDelivery: deliveries.get(body.sessionId) };
          if (catalog && current.route && !info.locked) {
            try { info.models = Object.fromEntries(await catalog()); }
            catch (error) { info.catalogError = error.message; }
          }
          return reply(info);
        }
        if (body.action === 'mode') {
          if (body.mode !== 'normal' && (!catalog || !current.route || body.provider !== current.route.provider || typeof body.model !== 'string')) throw new Error('当前通道未配置 Codex 模式');
          const entry = body.mode === 'normal' ? undefined : (await catalog()).get(body.model);
          const work = chooseWork(body.model, body.mode, body.seconds, entry);
          const result = await state.setWork(body.sessionId, work);
          if (work?.mode !== 'persistent') turns.clear(body.sessionId);
          return reply(result);
        }
        if (body.action === 'set') return reply({ ...await setTier(body.sessionId, body.fast), configured: Boolean(current.route), provider: current.route?.provider ?? '' });
        throw new Error('未知操作');
      } catch (error) { return reply({ error: error.message }, 400); }
    },
  }));
}

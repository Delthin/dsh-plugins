import { httpEndpoint } from './config.js';

export function capabilities(rows) {
  if (!Array.isArray(rows)) throw new Error('未收到 Codex 模型目录，请检查 client_version 支持');
  const models = new Map();
  for (const row of rows) {
    if (!row?.slug || !Array.isArray(row.supported_reasoning_levels)) continue;
    const levels = row.supported_reasoning_levels.map(item => item.effort);
    const efforts = levels.filter(id => ['off','minimal','low','medium','high','xhigh','max'].includes(id));
    const modes = {};
    const agentEffort = row.multi_agent_reasoning_effort;
    if (levels.includes('ultra') && efforts.length) {
      modes.ultra = efforts.includes(agentEffort) ? agentEffort : efforts.includes('max') ? 'max' : efforts.at(-1);
    }
    const messages = row.model_messages;
    const seconds = messages?.persistent_turn_budget?.budget_seconds;
    if (levels.includes('persistent') && messages?.persistent_instructions?.trim() && Number.isSafeInteger(seconds) && seconds > 0) {
      modes.persistent = Math.min(seconds, 86400);
    }
    models.set(row.slug, { efforts, modes });
  }
  return models;
}

export function createCatalog(ctx, config) {
  if (!config.catalogURL) return;
  const url = httpEndpoint(config.catalogURL);
  if (url.protocol !== 'https:' || url.search) throw new Error('Codex 目录需要不含查询参数的可信 HTTPS 地址');
  url.searchParams.set('client_version', '0.177.1');
  const ref = config.catalogKeyEnv;
  if (!/^[A-Za-z_][A-Za-z_0-9]*$/.test(ref ?? '')) throw new Error('请设置 Codex 目录的凭证引用');
  let cache, pending, expires = 0;
  async function load() {
    const secret = await ctx.get('credentials')?.resolve(ref);
    if (!secret?.value) throw new Error('未找到 Codex 目录凭证');
    const result = await fetch(url, { headers: { authorization: `Bearer ${secret.value}` }, redirect: 'error', signal: AbortSignal.timeout(8000) });
    if (!result.ok) throw new Error('Codex 目录请求失败：HTTP ' + result.status);
    cache = capabilities((await result.json()).models);
    expires = Date.now() + 300000;
    return cache;
  }
  return async () => {
    if (Date.now() < expires) return cache;
    return pending ??= load().finally(() => { pending = undefined; });
  };
}

export function chooseWork(model, mode, budget, entry) {
  if (mode === 'normal') return;
  if (!['ultra','persistent'].includes(mode) || !entry?.modes[mode]) throw new Error('当前模型未开放此工作模式');
  if (mode === 'ultra') return { model, mode };
  const seconds = budget ?? entry.modes.persistent;
  if (!Number.isInteger(seconds) || seconds <= 0 || seconds > entry.modes.persistent) throw new Error('超出模型持续工作预算');
  return { model, mode, seconds };
}

// Bind the budget to a real DSH turn, not a network attempt or a tool step.
export function createTurns(ctx) {
  const turns = new Map();
  function clear(id) {
    clearTimeout(turns.get(id)?.timer);
    turns.delete(id);
  }
  ctx.on('session/event', (session, event) => {
    if (event.type === 'turn/start' || event.type === 'turn/end') clear(session.id);
  });
  ctx.on('agent/disposed', ({ agent }) => clear(agent.id));
  ctx.effect(() => () => { for (const id of turns.keys()) clear(id); });
  return {
    clear,
    deadline: id => turns.get(id)?.deadline,
    prepare(id, work, entry) {
      const key = JSON.stringify(work);
      const previous = turns.get(id);
      if (previous?.key === key) return previous;
      clear(id);
      const turn = { key, effort: entry.modes.ultra };
      if (work.mode === 'persistent') {
        const agent = ctx.get('agents')?.get(id);
        if (!agent) throw new Error('持续模式需要活动的 DSH 会话');
        turn.effort = 'disabled';
        turn.deadline = Date.now() + work.seconds * 1000;
        turn.timer = setTimeout(() => {
          if (turns.get(id) === turn) agent.cancel({ kind: 'hook', reason: 'Codex Persistent 工作预算已用完' }, { keepInbox: true });
        }, work.seconds * 1000);
        turn.timer.unref();
      }
      turns.set(id, turn);
      return turn;
    },
  };
}

function applyMode(input, turn) {
  const guidance = turn.deadline
    ? `Persistent: the deadline for this turn is ${new Date(turn.deadline).toISOString()}. Use the time available to finish the authorized task, try alternatives, and verify the result. Track progress across tool calls and compaction. Check time with codex_clock when needed. Finish early when done; stop on cancellation, required user input or a real blocker. Never wait just to use the budget or start another turn to extend it.`
    : 'Ultra: proactively split genuinely independent work across the available DSH Agent Team when useful. Use spawn_role and the enabled role directory when available; respect the allowed models, tools, permissions and concurrency. Give each worker a disjoint scope, continue independent work, wait for required results and verify integration. Handle small tasks directly.';
  // Keep the addition at the same boundary during tool loops. Re-anchor after compaction.
  if (!turn.anchor || turn.anchor > input.length || input.some((item, i) => item.type === 'compaction' && i >= turn.anchor - 1)) turn.anchor = input.length;
  input.splice(turn.anchor, 0, { role: 'developer', content: [{ type: 'input_text', text: guidance }] });
}

export function adaptRequest(body, model, turn, clips) {
  if (body.model !== model || !Array.isArray(body.input)) throw new Error('Codex request mismatch');
  if (turn) {
    body.reasoning = { ...body.reasoning, effort: turn.effort };
    const update = body.input.findLast(item => item.type === 'configuration_update' && item.reasoning?.effort);
    if (update) update.reasoning.effort = turn.effort;
    applyMode(body.input, turn);
  }
  for (const item of body.input) {
    if (item.type !== 'function_call_output') continue;
    const parts = clips?.get(item.call_id);
    if (!parts) continue;
    const prior = Array.isArray(item.output) ? item.output : [{ type: 'input_text', text: item.output }];
    item.output = [...prior, ...parts];
  }
}

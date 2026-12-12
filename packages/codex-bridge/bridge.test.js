import test from 'node:test';
import assert from 'node:assert/strict';
import { capabilities, chooseWork, adaptRequest, createTurns } from './bridge.js';
import { createTierState } from './state.js';
import { publicAddress, registerMedia } from './media.js';

const model = 'gpt-6.3-astra';
const row = { slug: model, multi_agent_reasoning_effort: 'xhigh',
  supported_reasoning_levels: ['low','xhigh','max','ultra','persistent'].map(effort => ({ effort })),
  model_messages: { persistent_instructions: 'catalog metadata', persistent_turn_budget: { budget_seconds: 86400 } } };
const entry = capabilities([row]).get(model);

test('modes use the model catalog independently of speed and fixed reasoning', async () => {
  const incomplete = capabilities([{ ...row, model_messages: {} }]).get(model);
  assert.throws(() => chooseWork(model, 'persistent', 3600, incomplete));
  assert.throws(() => chooseWork(model, 'persistent', 86401, entry));
  const records = new Map();
  const state = createTierState({ get: id => records.get(id), put: (id, value) => records.set(id, value) }, () => undefined);
  await Promise.all([state.setWork('a', chooseWork(model, 'ultra', null, entry)), state.set('a', true)]);
  assert.deepEqual(records.get('a'), { fast: true, work: { model, mode: 'ultra' } });
  const turns = createTurns({ on() {}, effect() {} });
  const turn = turns.prepare('a', records.get('a').work, entry);
  const input = [{ role: 'user', content: 'task' }];
  const body = { model, input, reasoning: { effort: 'low' } };
  adaptRequest(body, model, turn);
  assert.equal(body.reasoning.effort, 'xhigh');
  const guidance = input.at(-1).content[0].text;
  assert.match(guidance, /DSH Agent Team/);
  assert.doesNotMatch(guidance, /spawn_role|role directory/i);
  assert.equal(body.service_tier, undefined);
  assert.equal((await state.setWork('a', undefined)).fast, true);
});

test('a Persistent turn keeps its original deadline after compaction and preserves pending inbox work', t => {
  t.mock.timers.enable({ apis: ['Date','setTimeout'] });
  const hooks = new Map(), cancelled = [];
  const agent = { cancel: (...args) => cancelled.push(args) };
  const turns = createTurns({ on: (key, fn) => hooks.set(key, fn), get: () => ({ get: () => agent }), effect() {} });
  const work = chooseWork(model, 'persistent', 60, entry);
  const turn = turns.prepare('a', work, entry);
  t.mock.timers.tick(30000);
  assert.equal(turns.prepare('a', work, entry).deadline, turn.deadline);
  const body = { model, input: [{ type: 'compaction', encrypted_content: 'checkpoint' }] };
  adaptRequest(body, model, turn);
  assert.equal(body.reasoning.effort, 'disabled');
  assert.equal(body.input[0].encrypted_content, 'checkpoint');
  assert.ok(body.input.at(-1).content[0].text.includes(new Date(turn.deadline).toISOString()));
  t.mock.timers.tick(30000);
  assert.equal(cancelled[0][1].keepInbox, true);
  hooks.get('session/event')({ id: 'a' }, { type: 'turn/end' });
  turns.prepare('a', work, entry);
  hooks.get('session/event')({ id: 'a' }, { type: 'turn/end' });
  t.mock.timers.tick(60000);
  assert.equal(cancelled.length, 1);
});

test('only the matching PTC tool output gets the requested recording', async t => {
  for (const ip of ['127.0.0.1','169.254.169.254','10.0.0.1','::1','192.168.1.1']) assert.equal(publicAddress(ip), false);
  const { spawnSync } = await import('node:child_process');
  if (['ffmpeg','ffprobe'].some(cmd => spawnSync(cmd, ['-version']).error?.code === 'ENOENT')) return t.skip('FFmpeg is optional');
  const recording = spawnSync('ffmpeg', ['-v','error','-f','lavfi','-i','sine=duration=1','-f','wav','pipe:1']);
  const provider = 'test', sessionId = 'a';
  const session = { requestHeader: () => ({ config: { provider, model } }), snapshotEvents: () => [] };
  let tool;
  const ctx = { inject: (_, init) => init(ctx), on() {}, effect: fn => fn(), tools: { register: value => { tool = value; } },
    workingDirectory: { ensure: () => '.' }, fs: { resolve: p => p, contains: () => true, stat: () => ({ type: 'file' }), readBytes: () => recording.stdout } };
  const media = registerMedia(ctx, () => ({ provider }));
  const exec = { agent: { id: sessionId, session }, rootCallId: 'call_1|fc_x', callId: 'nested', signal: new AbortController().signal };
  await assert.rejects(tool.execute({ source: 'https://example.org/not-requested' }, exec), /当前会话/);
  const result = await tool.execute({ source: 'test.wav', seconds: 0.5 }, exec);
  assert.equal(result.audio, true);
  const options = { model, sessionId, messages: [{ role: 'tool', toolCallId: exec.rootCallId }] };
  assert.equal(media({ ...options, sessionId: 'b' }), undefined);
  const body = { model, input: [{ type: 'function_call_output', call_id: 'call_1', output: 'read' }] };
  adaptRequest(body, model, undefined, media(options));
  assert.match(body.input[0].output.at(-1).audio_url, /^data:audio\/wav;base64,UklG/);
});

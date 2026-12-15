import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { tmpdir } from 'node:os';
import { Playground, classify, cleanRelative, filesIn, ruleOf, redact, comparisonMatrix } from '../core.js';
import { collectFingerprint } from '../fingerprint.js';

test('version snapshots remain immutable and survive reopening; authority and grading fail closed', async () => {
  const base = tmpdir();
  await fs.mkdir(base, { recursive: true });
  const root = await fs.mkdtemp(path.join(base, 'dsh-playground-check-'));
  assert(path.resolve(root).startsWith(path.join(base, 'dsh-playground-check-')));
  let app;
  try {
    app = new Playground(root); await app.init();
    const initial = app.snapshot();
    assert.equal(initial.tasks.length, 12); assert.equal(initial.runs.length, 0);
    for (const suite of ['dailySuite', 'popularSuite']) {
      const tasks = initial.tasks.filter(task => task.suite === suite);
      assert.equal(tasks.length, 4);
      for (const { id, versions } of tasks) {
        for (const file of ['solution/solve.sh', 'tests/Dockerfile', 'tests/verify.py']) {
          assert(versions[0].files.includes(file), `${id} missing ${file}`);
        }
      }
    }
    for (const task of initial.tasks.slice(0, 2)) { assert.equal(task.calibration.baseline, 0); assert.equal(task.calibration.oracle, 1); assert.equal(task.calibration.agentTrials, 0); }
    const task = initial.tasks[0], version = task.versions[0];
    const original = await app.taskFile({ taskId: task.id, versionId: version.id, file: 'instruction.md' });
    const request = { taskId: task.id, versionId: version.id, label: 'v2', edits: { 'instruction.md': original.text + '\nAdditional acceptance detail.\n' }, rule: { key: 'reward', threshold: 0.9 }, expectedRevision: initial.revision };
    const changed = await app.newVersion(request);
    assert.equal(changed.tasks[0].versions.length, 2);
    assert.deepEqual(await app.taskFile({ taskId: task.id, versionId: version.id, file: 'instruction.md' }), original);
    await assert.rejects(app.newVersion({ ...request, label: 'v3' }), /刷新/);
    await assert.rejects(app.start({ agent: 'dsh', confirm: true, budgetConfirmed: true }), /用户/);
    await assert.rejects(app.action({ action: 'import', path: '/tmp', title: 'new' }), /只能由用户/);
    await assert.rejects(app.action({ action: 'configure', harbor: '/bin/sh' }), /只能由用户/);
    await assert.rejects(app.taskFile({ taskId: task.id, versionId: version.id, file: '../state.json' }), /文件路径/);
    assert(initial.tasks.slice(2).every(task => task.calibration === null));
    const preserved = structuredClone(app.state.tasks.slice(0, 2));
    app.state.tasks = app.state.tasks.slice(0, 2); await app.save();
    await app.close(); app = new Playground(root); await app.init();
    assert.deepEqual(app.snapshot().tasks.slice(0, 2), preserved);
    assert.deepEqual(app.snapshot().tasks.map(t => t.id), initial.tasks.map(t => t.id));
    const installed = app.snapshot().tasks.map(task => task.versions[0].id);
    await app.close(); app = new Playground(root); await app.init();
    assert.deepEqual(app.snapshot().tasks.map(task => task.versions[0].id), installed);
    const reopened = app.snapshot(); assert.equal(reopened.tasks[0].versions[1].label, 'v2');
    assert.equal(reopened.tasks[0].versions[0].rule.threshold, 1);
    assert.equal(reopened.tasks[0].versions[1].rule.threshold, 0.9);
    const rule = ruleOf({ key: 'reward', threshold: 1 });
    const finished_at = '2026-12-02T00:00:00Z';
    assert.equal(classify({ finished_at, verifier_result: { rewards: { reward: 1 } } }, rule).status, 'passed');
    assert.equal(classify({ finished_at, verifier_result: { rewards: { reward: 0 } } }, rule).status, 'failed');
    assert.equal(classify({ finished_at }, rule).status, 'error');
    assert.equal(classify({ finished_at, exception_info: { exception_message: 'verifier crashed' }, verifier_result: { rewards: { reward: 1 } } }, rule).status, 'error');
    assert.equal(classify({ verifier_result: { rewards: { reward: 1 } } }, rule).status, 'error');
    assert.equal(classify({ finished_at, exception_info: { exception_type: 'AgentTimeoutError' } }, rule).status, 'timed_out');
    assert.equal(classify({ finished_at, exception_info: { exception_type: 'CancelledError' } }, rule).status, 'cancelled');
    const route = { harbor: 'harbor', provider: 'openai-compatible', baseURL: 'https://example.com/v1', model: 'org/model', contextWindow: 32768, maxTokens: 8192, timeout: 60, budget: 1 };
    await app.configure(route);
    assert.equal(app.snapshot().settings.baseURL, route.baseURL);
    await assert.rejects(app.configure({ ...route, baseURL: 'https://user:secret@example.com/v1' }), /HTTPS/);
    await assert.rejects(app.configure({ ...route, maxTokens: 65536 }), /单次输出/);
    const evidenceFile = 'job/trial/verifier/details.json';
    const evidenceDir = path.join(root, 'runs', 'test-run');
    await fs.mkdir(path.join(evidenceDir, 'job/trial/verifier'), { recursive: true });
    await fs.writeFile(path.join(evidenceDir, evidenceFile), JSON.stringify({ reward: 0, error: 'Changed source material' }));
    app.state.runs.push({ id: 'test-run', status: 'failed', reward: 0, evidence: [evidenceFile] });
    const detail = await app.detail('test-run');
    assert.equal(detail.verification.reason, 'Changed source material');
    assert.equal(detail.resultSummary, null);
    assert.equal(detail.trace, null);
    app.state.runs[0].status = 'running'; await app.save(); await app.close();
    app = new Playground(root); await app.init();
    assert.equal(app.run('test-run').status, 'interrupted');
    assert(app.run('test-run').evidence.includes(evidenceFile));
    assert.equal((await app.detail('test-run')).verification.reason, 'Changed source material');
    assert.throws(() => cleanRelative('/etc/passwd'));
    assert.equal(redact('before credential-value after', 'credential-value'), 'before [REDACTED] after');
  } finally {
    if (app) await app.close();
    const resolved = path.resolve(root);
    assert(resolved.startsWith(path.join(base, 'dsh-playground-check-')));
    await fs.rm(resolved, { recursive: true });
  }
});

test('fingerprints require browser budget consent and keep independent replies separate from trials', async t => {
  const root = await fs.mkdtemp(path.join(tmpdir(), 'playground-fp-'));
  const app = new Playground(root);
  t.after(async () => { await app.close(); await fs.rm(root, { recursive: true, force: true }); });
  await app.init();
  const input = { action: 'startFingerprint', confirm: true, budgetConfirmed: true, expectedRevision: app.state.revision };
  await assert.rejects(app.action(input), /界面/);
  await assert.rejects(app.action({ ...input, budgetConfirmed: false }, true), /预算/);
  await assert.rejects(app.action({ action: 'stopFingerprint' }), /用户/);
  const calls = [];
  const record = { id: 'test', hostProvider: 'selected', model: 'listed', maxTokens: 2048 };
  const llm = { async *stream(options) {
    calls.push(options);
    yield { type: 'block-end', index: 0, block: { type: 'reasoning', text: '123, 456' } };
    yield { type: 'text-delta', index: 1, text: '10, 20' };
    yield { type: 'block-end', index: 1, block: { type: 'text', text: '10, 20' } };
    yield { type: 'finish', reason: { kind: 'stop' } };
  } };
  const detector = { analyze(outputs) {
    assert.deepEqual(outputs.map(o => o.text), ['10, 20', '10, 20', '10, 20']);
    return { decision: 'unscorable', diagnostics: outputs.map(() => ({ accepted: false })), used_outputs: 0, results: [] };
  } };
  await collectFingerprint(llm, record, detector, new AbortController().signal);
  assert.equal(new Set(calls.map(call => call.sessionId)).size, 3);
  assert(calls.every(call => call.messages.length === 1 && call.provider === 'selected' && call.model === 'listed' && !call.tools));
  assert.deepEqual(record.candidates, []);
  app.state.fingerprints.push(record); await app.save();
  const reopened = new Playground(root); await reopened.init();
  assert.equal(reopened.snapshot().fingerprints[0].status, 'interrupted');
  assert.equal(reopened.snapshot().fingerprints[0].samples[0].numbers, undefined);
  assert.equal(reopened.snapshot().runs.length, 0);
  await reopened.close();
});

test('native host relay pins the authorized route without exporting credentials or host attachments', async t => {
  const { startModelRelay } = await import('../model-relay.js');
  const root = await fs.mkdtemp(path.join(tmpdir(), 'playground-host-route-'));
  const calls = [];
  const model = { id: 'terra', name: 'Terra', provider: 'test-route', context: { contextWindow: 128000 }, defaultMaxTokens: 4096 };
  const llm = { listProviders: () => [{ id: 'test-route', name: 'Test' }], listModels: async () => [model], resolveModelInfo: async () => model,
    async *stream(options) { calls.push(options); yield { type: 'finish', reason: { kind: 'completed' } }; } };
  const app = new Playground(root, { get(name) { assert.equal(name, 'llm'); return llm; } });
  t.after(async () => { await app.close(); await fs.rm(root, { recursive: true, force: true }); });
  await app.init();
  assert.deepEqual(await app.action({ action: 'models', hostProvider: 'test-route' }), {
    providers: [{ id: 'test-route', name: 'Test' }], models: [{ id: 'terra', name: 'Terra' }],
  });
  assert.deepEqual((await app.action({ action: 'models', hostProvider: 'missing' })).models, []);
  const config = { harbor: 'harbor', provider: 'host', hostProvider: 'test-route', model: 'terra', timeout: 300, budget: 1 };
  await assert.rejects(app.configure({ ...config, maxTokens: 128001 }), /输出上限/);
  await app.configure(config);
  const settings = app.snapshot().settings;
  assert.equal(settings.contextWindow, 128000);
  assert.equal((await app.hostRoute(settings)).defaultMaxTokens, settings.maxTokens);
  assert.equal(settings.transport, 'native-llm');
  assert.equal(settings.hostProfile, undefined);
  await assert.rejects(app.hostRoute({ ...settings, model: 'other' }), /模型不在/);
  const relay = await startModelRelay(llm, settings, 'test-run');
  t.after(() => relay.close());
  const url = relay.url.replace('host.docker.internal', '127.0.0.1');
  const request = { provider: 'test-route', model: 'terra', messages: [{ role: 'user', content: [{ type: 'text', text: 'Test transport only' }] }], sessionId: 'private-host-session', maxTokens: 999999 };
  const send = value => fetch(url, { method: 'POST', headers: { authorization: 'Bearer ' + relay.token }, body: JSON.stringify(value) });
  assert.equal((await fetch(url)).status, 401);
  assert.equal((await send({ ...request, model: 'other' })).status, 400);
  assert.equal((await send({ ...request, messages: [{ role: 'user', content: [{ type: 'file', attachment: { path: '/private/file' } }] }] })).status, 400);
  assert.equal(calls.length, 0);
  const response = await send(request);
  assert.equal(response.status, 200);
  assert.equal(JSON.parse((await response.text()).trim()).type, 'finish');
  assert.equal(calls[0].sessionId, 'playground-test-run');
  assert.equal(calls[0].maxTokens, 8192);
  assert.equal(calls[0].provider, settings.hostProvider);
  let aborted = false;
  llm.stream = async function* (options) {
    yield { type: 'text-delta', index: 0, text: 'test' };
    await new Promise(resolve => options.signal.addEventListener('abort', () => { aborted = true; resolve(); }, { once: true }));
  };
  const pending = await send(request);
  const reader = pending.body.getReader(); await reader.read();
  await relay.close();
  assert.equal(aborted, true);
  await reader.cancel().catch(() => {});
});

test('cancel, timeout and unload end in-flight model streams and close the run-scoped endpoint', { timeout: 15000 }, async t => {
  const root = await fs.mkdtemp(path.join(tmpdir(), 'playground-lifecycle-'));
  const model = { id: 'sample', name: 'Sample', provider: 'local' };
  let upstream;
  const llm = {
    listProviders: () => [{ id: 'local' }], listModels: async () => [model], resolveModelInfo: async () => model,
    async *stream({ signal }) {
      upstream = signal;
      yield { type: 'text-delta', text: 'pending' };
      await once(signal, 'abort');
    },
  };
  const app = new Playground(root, { get: () => llm });
  t.after(async () => { await app.close(); await fs.rm(root, { recursive: true, force: true }); });
  await app.init();
  const harbor = path.join(root, 'runner.mjs');
  await fs.writeFile(harbor, [
    '#!/usr/bin/env node',
    "import fs from 'node:fs';",
    "process.on('SIGUSR2', () => {",
    "  fs.mkdirSync('job/trial', { recursive: true });",
    "  fs.writeFileSync('job/trial/result.json', JSON.stringify({ exception_info: { exception_type: 'AgentTimeoutError' } }));",
    '  process.exit(0);',
    '});',
    "process.stdout.write('ready');",
    'setInterval(() => {}, 1000);',
  ].join('\n'), { mode: 0o700 });
  await app.configure({ harbor, provider: 'host', hostProvider: model.provider, model: model.id, timeout: 30, budget: 1 });
  app.probe = async () => ({ harbor: { ok: true }, docker: { ok: true }, dsh: { version: 'test' } });
  const task = app.state.tasks[0];
  for (const status of ['cancelled', 'timed_out', 'interrupted']) {
    const { runs: [run] } = await app.start({ taskId: task.id, versionId: task.versions[0].id, expectedRevision: app.state.revision, agent: 'dsh', confirm: true, budgetConfirmed: true }, true);
    const { child, relay, settled } = app.active.get(run.id);
    if (!app.run(run.id).log) await once(child.stdout, 'data', { signal: t.signal });
    const url = relay.url.replace('host.docker.internal', '127.0.0.1');
    const response = await fetch(url, {
      method: 'POST', headers: { authorization: 'Bearer ' + relay.token },
      body: JSON.stringify({ provider: model.provider, model: model.id, messages: [] }),
    });
    assert.equal(response.status, 200);
    assert.equal(upstream.aborted, false);
    if (status === 'cancelled') await app.stop(run.id, true);
    if (status === 'timed_out') child.kill('SIGUSR2');
    if (status === 'interrupted') await app.close();
    await settled;
    assert.equal(upstream.aborted, true);
    await assert.rejects(fetch(url), error => error.cause?.code === 'ECONNREFUSED');
    assert.equal(app.active.size, 0);
    assert.equal(app.run(run.id).executionStatus, status);
    assert.equal(app.run(run.id).reward, null);
  }
});

test('experiments pin the reviewed combinations, stop before the next slot and resume only pending work', { timeout: 20000 }, async t => {
  const root = await fs.mkdtemp(path.join(tmpdir(), 'playground-experiment-'));
  const models = ['control', 'candidate'].map(id => ({ provider: 'local', id, name: id }));
  const llm = {
    listProviders: () => [{ id: 'local' }], listModels: async () => models,
    resolveModelInfo: async (_, id) => models.find(m => m.id === id),
  };
  const harbor = path.join(root, 'trial.mjs');
  await fs.writeFile(harbor, [
    '#!/usr/bin/env node',
    "import fs from 'node:fs';",
    "const job = JSON.parse(fs.readFileSync('job.json'));",
    "fs.mkdirSync('job/trial', { recursive: true });",
    "const reward = job.agents[0].model_name === 'control' ? 1 : 0;",
    "fs.writeFileSync('job/trial/result.json', JSON.stringify({ finished_at: new Date(), verifier_result: { rewards: { reward } } }));",
  ].join('\n'), { mode: 0o700 });
  const open = async () => {
    const instance = new Playground(root, { get: () => llm });
    await instance.init();
    instance.probe = async () => ({ harbor: { ok: true }, docker: { ok: true }, dsh: { version: 'test' } });
    return instance;
  };
  let app = await open();
  t.after(async () => { await app.close(); await fs.rm(root, { recursive: true, force: true }); });
  await app.configure({ harbor, provider: 'host', hostProvider: 'local', model: 'control', timeout: 45, budget: 1 });
  const tasks = app.state.tasks.slice(0, 2).map(task => ({ taskId: task.id, versionId: task.versions[0].id }));
  const draft = { action: 'previewExperiment', title: 'Pair', tasks, repeats: 2, expectedRevision: app.state.revision,
    models: models.map(m => ({ provider: 'host', hostProvider: m.provider, model: m.id })) };
  const plan = await app.action(draft, true);
  const start = { action: 'startExperiment', expectedRevision: app.state.revision, confirm: true, budgetConfirmed: true, plan };
  await assert.rejects(app.action(start), /界面/);
  await assert.rejects(app.action({ ...start, budgetConfirmed: false }, true), /预算/);
  await assert.rejects(app.action({ ...draft, repeats: 26 }, true), /100/);
  const tampered = structuredClone(start); tampered.plan.models[1].harbor = '/bin/sh';
  await assert.rejects(app.action(tampered, true), /重新预览/);
  const { experiments: [first] } = await app.action(start, true);
  const active = app.active.get(first.slots[0].runId);
  await app.action({ action: 'pauseExperiment', experimentId: first.id }, true);
  await active.settled;
  assert.equal(app.state.runs[0].status, 'cancelled');
  await app.close(); app = await open();
  const resumed = { ...start, experimentId: first.id, expectedRevision: app.state.revision };
  await assert.rejects(app.action({ ...resumed, confirm: false }, true), /预算/);
  assert.equal(app.active.size, 0);
  await app.configure({ ...app.state.settings, model: 'candidate', timeout: 120 });
  await app.action({ ...resumed, expectedRevision: app.state.revision }, true);
  const experiment = app.experiment(first.id);
  while (experiment.status === 'running') {
    const [entry] = app.active.values();
    if (entry) await entry.settled;
    await app.queue;
  }
  assert.equal(experiment.status, 'finished');
  assert.equal(new Set(experiment.slots.map(s => s.runId)).size, 8);
  assert.equal(app.state.runs.length, 8);
  for (const slot of experiment.slots.slice(1)) {
    const run = app.run(slot.runId);
    assert.equal(run.settings.timeout, 45);
    assert.equal(run.settings.model, models[slot.modelIndex].id);
    assert.equal(run.reward, 1 - slot.modelIndex);
  }
  const original = app.run(experiment.slots[2].runId);
  const request = { action: 'regrade', mode: 'threshold', threshold: 2, runId: original.id, versionId: original.versionId, expectedRevision: app.state.revision, confirm: true };
  await assert.rejects(app.action(request), /界面/);
  const graded = await app.action(request, true);
  assert.equal(graded.runs[0].status, 'failed');
  assert.equal(graded.runs[0].regradeOf, original.id);
  assert.equal(original.status, 'passed');
  assert.equal(graded.matrix.rows.flatMap(row => row.runIds).length, 8);
  const copy = await app.action({ ...draft, sourceId: original.id, expectedRevision: app.state.revision }, true);
  assert.equal(copy.models[0].timeout, 45);
  assert.equal(app.state.settings.model, 'candidate');
  await assert.rejects(app.action({ ...request, expectedRevision: app.state.revision, mode: 'verifier' }, true), /清单/);
});

function fixtureSecret(t) {
  const previous = process.env.DSH_PLAYGROUND_API_KEY;
  const secret = 'test_credential_"with\\escapes_2748';
  process.env.DSH_PLAYGROUND_API_KEY = secret;
  t.after(() => {
    if (previous === undefined) delete process.env.DSH_PLAYGROUND_API_KEY;
    else process.env.DSH_PLAYGROUND_API_KEY = previous;
  });
  return secret;
}

async function detailFixture(t, contents, missing = [], overrides = {}) {
  const root = await fs.mkdtemp(path.join(tmpdir(), 'dsh-playground-detail-'));
  t.after(() => fs.rm(root, { recursive: true }));
  const app = new Playground(root);
  await app.init();
  const run = {
    id: 'test-run', status: 'failed', evidence: [...Object.keys(contents), ...missing], log: 'recorded output',
    events: [{ event: 'end' }], timings: { agent: { started_at: '2026-12-02T00:00:01Z' } }, ...overrides,
  };
  for (const [file, data] of Object.entries(contents)) {
    const full = path.join(root, 'runs', run.id, file);
    await fs.mkdir(path.dirname(full), { recursive: true });
    await fs.writeFile(full, data);
  }
  app.state.runs.push(run);
  await app.save();
  return { app, run, directory: path.join(root, 'runs', run.id) };
}

test('detail projects the trial result, sanitized DSH events, and ordered evidence metadata', async t => {
  const resultFile = 'job/trial/result.json';
  const traceFile = 'job/trial/agent/dsh.jsonl';
  const secret = fixtureSecret(t);
  const startedAt = '2026-12-02T00:00:00Z';
  const finishedAt = '2026-12-02T00:00:10Z';
  const longText = `内容 ${secret} ${'x'.repeat(4100)}`;
  const step = {
    type: 'status', phase: 'step_end', ts: startedAt, call: { name: 'read' },
    usage: { inputTokens: 12, outputTokens: 0, totalTokens: 16, cacheReadTokens: 4, cacheTokens: 8 },
    message: longText,
  };
  const unknown = {
    type: 'future_event', reason: { kind: 'finished', message: 'extension event' },
    usage: { inputTokens: '12', cacheTokens: 2 },
    payload: { [secret]: secret, notes: [secret] },
  };
  const malformed = `{not JSON ${secret} ${'x'.repeat(2100)}`;
  const namedArtifact = 'artifacts/sk-fixture_filename_123456789012345.txt';
  const contents = {
    'job/result.json': '{}',
    [resultFile]: JSON.stringify({
      started_at: startedAt, finished_at: finishedAt,
      verifier_result: { rewards: { reward: 0, [secret]: 0.25, label: 'failed', missing: null } },
      agent_result: { metadata: { [secret]: secret, attempts: 0, cached: false, note: null, nested: { secret }, list: [secret] } },
      exception_info: { exception_type: `RunnerError ${secret}`, exception_message: longText },
    }),
    'job/trial/verifier/details.json': JSON.stringify({ error: `Changed ${secret}`, checks: [secret, false] }),
    [traceFile]: [JSON.stringify(step), '  ', JSON.stringify(unknown), malformed, ...Array(398).fill('{}')].join('\n'),
    'artifacts/verifier/output.txt': '产物',
    'job/trial/artifacts/agent/output.txt': 'artifact',
    'job/trial/agent/verifier/output.txt': 'agent output',
    'job/trial/logs/verifier/output.txt': 'trial log',
    'notes/agent/output.txt': 'notes',
    'events.jsonl': '',
    'console.log': 'recorded output',
    [namedArtifact]: 'notes',
  };
  const { app, run } = await detailFixture(t, contents, ['agent/removed.log']);
  const state = await fs.readFile(app.stateFile, 'utf8');
  const detail = await app.detail(run.id);
  const { resultSummary, trace, evidenceMeta, verification, ...original } = detail;
  assert.deepEqual(original, run);
  assert.deepEqual(verification, { file: 'job/trial/verifier/details.json', reason: 'Changed [REDACTED]', checks: ['[REDACTED]'] });
  assert.deepEqual(resultSummary, {
    file: resultFile, rewards: { reward: 0, '[REDACTED]': 0.25 },
    agentMetadata: { '[REDACTED]': '[REDACTED]', attempts: 0, cached: false, note: null },
    exception: { type: 'RunnerError [REDACTED]', message: longText.replace(secret, '[REDACTED]').slice(0, 2000) },
    startedAt, finishedAt,
  });
  assert.deepEqual(evidenceMeta, [...Object.keys(contents), 'agent/removed.log'].map((file, index) => ({
    path: redact(file, secret), bytes: Object.hasOwn(contents, file) ? Buffer.byteLength(contents[file]) : null,
    category: ['job', 'job', 'verifier', 'agent', 'artifacts', 'artifacts', 'agent', 'job', 'other', 'job', 'job', 'artifacts', 'agent'][index],
  })));
  assert.equal((await app.evidence({ runId: run.id, file: 'artifacts/[REDACTED].txt' })).text, 'notes');
  assert.equal(trace.file, traceFile);
  assert.equal(trace.totalLines, 401);
  assert.equal(trace.truncated, true);
  assert.equal(trace.truncatedByBytes, false);
  assert.equal(trace.truncatedByLines, true);
  assert.equal(trace.steps.length, 400);
  assert.equal(trace.steps.at(-1).line, 401);
  const sanitized = longText.replace(secret, '[REDACTED]');
  assert.deepEqual(trace.steps[0], {
    index: 0, line: 1, type: 'status', phase: 'step_end', timestamp: startedAt, title: 'status · step_end · read',
    summary: sanitized.slice(0, 320), toolName: 'read', usage: { inputTokens: 16, outputTokens: 0, cacheTokens: 4 },
    raw: { ...step, message: sanitized.slice(0, 4000) },
  });
  assert.deepEqual(trace.steps[1], {
    index: 1, line: 3, type: 'future_event', phase: null, timestamp: null, title: 'future_event · finished',
    summary: 'extension event', toolName: null, usage: { inputTokens: null, outputTokens: null, cacheTokens: 2 },
    raw: { ...unknown, payload: { '[REDACTED]': '[REDACTED]', notes: ['[REDACTED]'] } },
  });
  assert.deepEqual(trace.steps[2], {
    index: 2, line: 4, type: 'unparsed', phase: null, timestamp: null, title: 'unparsed',
    summary: malformed.replace(secret, '[REDACTED]').slice(0, 320), toolName: null, usage: null,
    raw: malformed.replace(secret, '[REDACTED]').slice(0, 2000),
  });
  assert.equal(await fs.readFile(app.stateFile, 'utf8'), state);
  assert.deepEqual(app.run(run.id), JSON.parse(state).runs[0]);
  const escapedSecret = JSON.stringify(secret).slice(1, -1);
  assert(!JSON.stringify(detail).includes(escapedSecret));
  assert(!JSON.stringify(app.state).includes(escapedSecret));
  const atifFile = 'job/trial/agent/trajectory.json';
  const rawResult = await fs.readFile(path.join(app.root, 'runs', run.id, resultFile), 'utf8');
  await fs.writeFile(path.join(app.root, 'runs', run.id, atifFile), JSON.stringify({ extra: { usage_semantics: 'prompt-includes-cache' }, final_metrics: { total_prompt_tokens: 16, total_completion_tokens: 0, total_cached_tokens: 4 } }));
  run.agent = 'dsh'; run.evidence.push(atifFile);
  await app.refreshTrajectoryUsage(run);
  assert.deepEqual(run.usage, { inputTokens: 16, outputTokens: 0, cacheTokens: 4, costUsd: null });
  assert.equal(run.usageSource, 'dsh-atif');
  assert.equal(await fs.readFile(path.join(app.root, 'runs', run.id, resultFile), 'utf8'), rawResult);
});

test('native DSH tool results retain call identity and readable redacted summaries', async t => {
  const secret = fixtureSecret(t);
  const file = 'job/trial/agent/dsh.jsonl';
  const events = [
    { type: 'tool_call', callId: 'one', tool: 'read', input: { path: 'example.csv' } },
    { type: 'tool_call', callId: 'two', tool: 'bash', input: { command: 'ls' } },
    { type: 'tool_result', callId: 'two', status: 'completed', result: `file ${secret}` },
    { type: 'tool_result', callId: 'one', status: 'error', result: 'Missing file' },
  ];
  const { app, run } = await detailFixture(t, { [file]: events.map(event => JSON.stringify(event)).join('\n') });
  const trace = (await app.detail(run.id)).trace;
  assert.equal(trace.steps[0].summary, JSON.stringify(events[0].input));
  assert.equal(trace.steps[2].toolName, 'bash');
  assert.equal(trace.steps[2].summary, 'file [REDACTED]');
  assert.equal(trace.steps[3].toolName, 'read');
  assert.equal(trace.steps[3].summary, 'Missing file');
});

test('live and recovered state retain valid events around damaged lines and only show Harbor traces', async t => {
  const secret = fixtureSecret(t);
  const timestamp = '2026-12-02T00:00:01Z';
  const events = [
    JSON.stringify({ event: 'start', timestamp, [secret]: { info: secret } }),
    '{broken',
    JSON.stringify({ event: 'agent-end', timestamp: 'invalid' }),
    'x'.repeat(2 * 1024 * 1024 + 1),
    '   ',
    JSON.stringify({ event: 'end', timestamp }),
  ].join('\n');
  const lookalike = 'job/trial/artifacts/agent/dsh.jsonl';
  const traceFile = 'job/trial/agent/dsh.jsonl';
  const firstLine = '{"type":"status","phase":"step_end"}\n';
  const { app, run, directory } = await detailFixture(t, { 'events.jsonl': events, [lookalike]: firstLine }, [], { status: 'running' });
  app.active.set(run.id, {});
  const state = await app.action({ action: 'state' });
  const expected = [{ event: 'start', timestamp, '[REDACTED]': { info: '[REDACTED]' } }, { event: 'end', timestamp }];
  assert.deepEqual(state.runs[0].events, expected);
  assert.equal(state.runs[0].phase, 'finished');
  assert(!JSON.stringify(state).includes(JSON.stringify(secret).slice(1, -1)));
  assert.equal((await app.detail(run.id)).trace, null);
  const tracePath = path.join(directory, traceFile);
  await fs.mkdir(path.dirname(tracePath), { recursive: true });
  await fs.writeFile(tracePath, firstLine + '{"type":"incomplete');
  const live = await app.detail(run.id);
  assert.equal(live.trace.file, traceFile);
  assert.equal(live.trace.totalLines, 1);
  assert.equal(live.trace.truncated, false);
  assert.equal((await app.evidence({ runId: run.id, file: traceFile })).text, firstLine);
  assert(!JSON.stringify(live).includes(JSON.stringify(secret).slice(1, -1)));
  app.active.delete(run.id);
  const reopened = new Playground(app.root);
  await reopened.init();
  const recovered = await reopened.detail(run.id);
  assert.equal(recovered.status, 'interrupted');
  assert.deepEqual(recovered.events, expected);
  assert.deepEqual(recovered.trace.steps.map(step => step.type), ['status', 'unparsed']);
  assert.equal((await reopened.evidence({ runId: run.id, file: traceFile })).text, firstLine + '{"type":"incomplete');
  assert(!JSON.stringify(reopened.state).includes(JSON.stringify(secret).slice(1, -1)));
});

test('storage reads reject symlinks at run, artifact, and task path components', async t => {
  const resultFile = 'job/trial/result.json';
  const traceFile = 'job/trial/agent/dsh.jsonl';
  const verifierFile = 'job/trial/verifier/details.json';
  const { app, run, directory } = await detailFixture(t, {
    [resultFile]: '{}', [traceFile]: '{}\n', [verifierFile]: '{"error":"outside"}',
    'events.jsonl': '{"event":"start","timestamp":"2026-12-02T00:00:01Z"}\n',
  }, [], { events: [] });
  const outside = await fs.mkdtemp(path.join(tmpdir(), 'dsh-playground-outside-'));
  t.after(() => fs.rm(outside, { recursive: true }));
  const moved = path.join(outside, 'run');
  await fs.rename(directory, moved);
  await fs.symlink(moved, directory, 'dir');
  const blocked = await app.detail(run.id);
  assert.equal(blocked.resultSummary, null);
  assert.equal(blocked.trace, null);
  assert.notEqual(blocked.verification.reason, 'outside');
  assert(blocked.evidenceMeta.every(entry => entry.bytes === null));
  await app.progress(run);
  assert.deepEqual(run.events, []);
  await assert.rejects(app.evidence({ runId: run.id, file: resultFile }), /产物不存在/);
  await assert.rejects(filesIn(app.root, `runs/${run.id}`), /符号链接/);

  await fs.unlink(directory);
  await fs.rename(moved, directory);
  const trial = path.join(directory, 'job', 'trial');
  await fs.rename(trial, path.join(outside, 'trial'));
  await fs.symlink(path.join(outside, 'trial'), trial, 'dir');
  const intermediate = await app.detail(run.id);
  assert.equal(intermediate.resultSummary, null);
  assert.equal(intermediate.trace, null);
  assert.notEqual(intermediate.verification.reason, 'outside');
  assert.equal(intermediate.evidenceMeta.find(entry => entry.path === traceFile).bytes, null);
  assert.deepEqual(await filesIn(app.root, `runs/${run.id}`), [`runs/${run.id}/events.jsonl`]);
  assert.equal((await app.evidence({ runId: run.id, file: 'events.jsonl' })).text, '{"event":"start","timestamp":"2026-12-02T00:00:01Z"}\n');

  const task = app.state.tasks[0], version = task.versions[0];
  const versionDir = app.versionPath(task.id, version.id);
  const localTarget = versionDir + '-moved';
  await fs.rename(versionDir, localTarget);
  await fs.symlink(localTarget, versionDir, 'dir');
  await assert.rejects(app.taskFile({ taskId: task.id, versionId: version.id, file: 'instruction.md' }), /符号链接/);

  await fs.rename(app.stateFile, path.join(outside, 'state.json'));
  await fs.symlink(path.join(outside, 'state.json'), app.stateFile);
  await assert.rejects(new Playground(app.root).init(), /符号链接/);
});

test('directory enumeration rejects an opened descriptor with the wrong identity', async t => {
  const { app, run, directory } = await detailFixture(t, { 'real.txt': 'safe' });
  const different = path.join(app.root, 'different');
  await fs.mkdir(different);
  await fs.writeFile(path.join(different, 'untrusted.txt'), 'untrusted');
  const open = fs.open;
  const requested = await fs.realpath(directory);
  t.mock.method(fs, 'open', (file, ...options) => open(file === requested ? different : file, ...options));
  await assert.rejects(filesIn(app.root, `runs/${run.id}`), { code: 'UNSAFE_STORAGE_PATH' });
});

test('task import rejects a symlink instead of silently dropping it', async t => {
  const { app } = await detailFixture(t, {});
  const task = app.state.tasks[0];
  const source = path.join(app.root, 'import');
  await fs.cp(app.versionPath(task.id, task.versions[0].id), source, { recursive: true });
  await fs.symlink('instruction.md', path.join(source, 'linked-instructions.md'));
  await assert.rejects(app.importTask({ path: source, title: 'Linked task' }), /符号链接/);
});

test('interrupted runs scrub results and retain evidence before the key is removed', async t => {
  const secret = fixtureSecret(t);
  const resultFile = 'job/trial/result.json';
  const verifierFile = 'job/trial/verifier/details.json';
  const traceFile = 'job/trial/agent/dsh.jsonl';
  const { app, run, directory } = await detailFixture(t, {
    [resultFile]: JSON.stringify({
      padding: 'x'.repeat(8 * 1024 * 1024),
      agent_result: { metadata: { [secret]: secret } },
      exception_info: { exception_type: 'RunnerError', exception_message: secret },
    }),
    [verifierFile]: JSON.stringify({ error: secret, checks: [secret] }),
    [traceFile]: JSON.stringify({ type: 'message', text: secret }) + '\n',
    'console.log': `Recovered console: ${secret}\n`,
  }, [], { status: 'running', evidence: [] });
  const recovered = new Playground(app.root);
  await recovered.init();
  delete process.env.DSH_PLAYGROUND_API_KEY;
  const reopened = new Playground(app.root);
  await reopened.init();
  const detail = await reopened.detail(run.id);
  assert.equal(detail.status, 'interrupted');
  assert.deepEqual(detail.resultSummary.agentMetadata, { '[REDACTED]': '[REDACTED]' });
  assert.equal(detail.resultSummary.exception.message, '[REDACTED]');
  assert.deepEqual(detail.verification, { file: verifierFile, reason: '[REDACTED]', checks: ['[REDACTED]'] });
  assert.equal(detail.trace.steps[0].summary, '[REDACTED]');
  assert.equal((await reopened.evidence({ runId: run.id, file: 'console.log' })).text, 'Recovered console: [REDACTED]\n');
  const result = await fs.readFile(path.join(directory, resultFile), 'utf8');
  const escapedSecret = JSON.stringify(secret).slice(1, -1);
  for (const output of [JSON.stringify(detail), JSON.stringify(reopened.state), result]) {
    assert(!output.includes(secret) && !output.includes(escapedSecret));
  }
});

test('cancellation preserves its execution state and a truncated console tail', { timeout: 10000 }, async t => {
  fixtureSecret(t);
  const root = await fs.mkdtemp(path.join(tmpdir(), 'dsh-playground-cancel-'));
  const app = new Playground(root);
  t.after(async () => { await app.close(); await fs.rm(root, { recursive: true, force: true }); });
  await app.init();
  const executable = path.join(root, 'test-harbor.mjs');
  await fs.writeFile(executable, [
    '#!/usr/bin/env node',
    "import fs from 'node:fs';",
    "fs.symlinkSync('missing-target', 'unsafe-artifact');",
    "process.on('SIGINT', () => process.exit(0));",
    "process.stdout.write('x'.repeat(200001) + 'ready');",
    'setInterval(() => {}, 1000);',
  ].join('\n'), { mode: 0o700 });
  app.state.settings.harbor = executable;
  app.probe = async () => ({ harbor: { ok: true, detail: 'test' }, docker: { ok: true } });
  const task = app.state.tasks[0], version = task.versions[0];
  const state = await app.start({ agent: 'nop', taskId: task.id, versionId: version.id, confirm: true, expectedRevision: app.state.revision }, true);
  const run = app.run(state.runs[0].id), active = app.active.get(run.id);
  while (!run.log.endsWith('ready')) await once(active.child.stdout, 'data', { signal: t.signal });
  await app.stop(run.id, true); await active.settled;
  assert.equal(run.status, 'cancelled');
  assert.equal(run.executionStatus, 'cancelled');
  assert.equal(run.reward, null);
  assert.equal(run.error, '用户停止运行');
  const persisted = JSON.parse(await fs.readFile(app.stateFile, 'utf8')).runs[0];
  assert.equal(persisted.status, 'cancelled');
  assert.equal(persisted.logTruncated, true);
  assert.equal(persisted.log, 'x'.repeat(199995) + 'ready');
  assert.equal((await app.detail(run.id)).logTruncated, true);
});

test('collection scrubs deeply nested JSON and JSONL without rewriting non-secret data', async t => {
  const secret = fixtureSecret(t);
  const nested = leaf => '{"outer":['.repeat(5000) + leaf + ']}'.repeat(5000);
  const unchanged = '{"exact": 12345678901234567890, "overflow": 1e400}';
  const original = nested(`{"keep":${unchanged},"sensitive":{${JSON.stringify(secret)}:${JSON.stringify(secret)}}}`);
  const expected = nested(`{"keep":${unchanged},"sensitive":{"[REDACTED]":"[REDACTED]"}}`);
  const json = 'artifacts/deep.json', jsonl = 'artifacts/deep.jsonl';
  const { app, run, directory } = await detailFixture(t, { [json]: original, [jsonl]: `${unchanged}\r\n${original}\r\n` });
  await app.collect(run);
  assert.equal(await fs.readFile(path.join(directory, json), 'utf8'), expected);
  assert.equal(await fs.readFile(path.join(directory, jsonl), 'utf8'), `${unchanged}\r\n${expected}\r\n`);
});

test('console withholds a split credential and collected large results stay redacted after key removal', { timeout: 10000 }, async t => {
  const secret = fixtureSecret(t);
  const prefix = secret.slice(0, 12);
  const { app } = await detailFixture(t, {});
  app.state.runs = [];
  const runner = path.join(app.root, 'harbor-fixture');
  await fs.writeFile(runner, `#!${process.execPath}
const fs = require('node:fs');
const secret = process.env.DSH_PLAYGROUND_API_KEY;
process.on('SIGUSR2', () => {
  fs.mkdirSync('job/trial', { recursive: true });
  fs.writeFileSync('job/trial/result.json', JSON.stringify({
    padding: 'x'.repeat(8 * 1024 * 1024),
    exception_info: { exception_type: 'RunnerError', exception_message: 'failure ' + secret },
  }));
  process.stdout.write(secret.slice(12) + ' after', () => process.exit(0));
});
process.stdout.write('before ' + secret.slice(0, 12));
setInterval(() => {}, 1000);
`, { mode: 0o700 });
  t.after(() => app.close());
  app.state.settings.harbor = runner;
  app.probe = async () => ({ harbor: { ok: true, detail: 'fixture' }, docker: { ok: true }, dsh: { version: 'test' } });
  const task = app.state.tasks[0], version = task.versions[0];
  const started = await app.start({
    taskId: task.id, versionId: version.id, expectedRevision: app.state.revision,
    agent: 'dsh', confirm: true, budgetConfirmed: true,
  }, true);
  const id = started.runs[0].id;
  const { child, settled } = app.active.get(id);
  if (!app.run(id).log) await once(child.stdout, 'data', { signal: t.signal });
  const live = await app.detail(id);
  assert.equal(live.log, 'before ');
  assert.equal(live.logTruncated, false);
  assert(!live.log.includes(prefix));
  assert(child.kill('SIGUSR2'));
  await settled;
  delete process.env.DSH_PLAYGROUND_API_KEY;
  const reopened = new Playground(app.root);
  await reopened.init();
  const detail = await reopened.detail(id);
  assert.equal(detail.log, 'before [REDACTED] after');
  assert.equal(detail.error, 'failure [REDACTED]');
  assert.equal(detail.resultSummary.exception.message, 'failure [REDACTED]');
  assert(detail.evidenceMeta.find(entry => entry.path === 'job/trial/result.json').bytes > 8 * 1024 * 1024);
  const escapedSecret = JSON.stringify(secret).slice(1, -1);
  const evidence = await fs.readFile(path.join(app.root, 'runs', id, 'job/trial/result.json'), 'utf8');
  assert.equal(JSON.parse(evidence).exception_info.exception_message, 'failure [REDACTED]');
  for (const output of [JSON.stringify(detail), JSON.stringify(reopened.state), await fs.readFile(reopened.stateFile, 'utf8'), evidence]) {
    assert(!output.includes(secret) && !output.includes(escapedSecret));
  }
});

test('detail caps trace bytes without parsing a cut line and tolerates an unreadable result', async t => {
  const traceFile = 'job/trial/agent/dsh.jsonl';
  const firstLine = '{"type":"status","phase":"step_end"}\n';
  const traceText = firstLine + '中'.repeat(700000) + '\n{"type":"outside_limit"}\n';
  const { app, run } = await detailFixture(t, { [traceFile]: traceText, 'job/trial/result.json': '{broken' });
  const { resultSummary, trace, evidenceMeta } = await app.detail(run.id);
  assert.equal(resultSummary, null);
  assert.equal(evidenceMeta[0].bytes, Buffer.byteLength(traceText));
  assert.equal(trace.truncated, true);
  assert.equal(trace.truncatedByBytes, true);
  assert.equal(trace.truncatedByLines, false);
  assert.equal(trace.totalLines, 1);
  assert.deepEqual(trace.steps.map(step => step.phase), ['step_end']);
});
test('model matrix separates configurations, versions and rules without counting failed execution as a score', () => {
  const rule = { key: 'reward', threshold: 1 };
  const settings = { provider: 'host', hostProvider: 'route', model: 'model-a', maxTokens: 8192, timeout: 300 };
  const run = { taskId: 'task', versionId: 'v1', agent: 'dsh', settings, rule, status: 'passed', reward: 1 };
  const matrix = comparisonMatrix({ tasks: [{ id: 'task', title: 'Task', versions: [{ id: 'v1', label: 'v1', rule }, { id: 'v2', label: 'v2', rule }] }], runs: [
    { ...run, id: 'error', status: 'error', reward: null }, { ...run, id: 'pass' },
    { ...run, id: 'other-model', settings: { ...settings, model: 'model-b' } },
    { ...run, id: 'other-config', settings: { ...settings, maxTokens: 4096 } },
    { ...run, id: 'other-version', versionId: 'v2', status: 'failed', reward: 0 },
    { ...run, id: 'other-rule', rule: { ...rule, threshold: 0.5 } },
  ] });
  assert.equal(matrix.columns.length, 5);
  assert.equal(matrix.rows.length, 3);
  const cell = matrix.rows.find(row => row.versionId === 'v1' && row.rule.threshold === 1).cells[2];
  assert.equal(cell.total, 2); assert.equal(cell.valid, 1); assert.equal(cell.passed, 1); assert.equal(cell.meanReward, 1);
  assert.equal(matrix.rows.find(row => row.versionId === 'v2').cells[2].passed, 0);
});

test('downloads preserve binary files, redact text, and export the original task with immutable evidence', async t => {
  const secret = fixtureSecret(t);
  const binary = Buffer.from([255, 254, 253]);
  const large = 'x'.repeat(2 * 1024 * 1024 + 1) + secret;
  const { app, run, directory } = await detailFixture(t, { 'artifacts/result.bin': binary, 'console.log': large, 'job/trial/result.json': JSON.stringify({ finished_at: '2026-12-02T00:00:10Z', verifier_result: { rewards: { reward: 1 } } }) });
  const task = app.state.tasks[2], version = task.versions[0];
  Object.assign(run, { taskId: task.id, versionId: version.id, rule: version.rule });
  const download = await app.prepareDownload({ runId: run.id, file: 'artifacts/result.bin' });
  try { assert.deepEqual(await fs.readFile(download.path), binary); } finally { await download.dispose(); }
  const text = await app.prepareDownload({ runId: run.id, file: 'console.log' });
  try { const value = await fs.readFile(text.path, 'utf8'); assert(value.endsWith('[REDACTED]')); assert(!value.includes(secret)); } finally { await text.dispose(); }
  const archive = await app.prepareDownload({ runId: run.id });
  try {
    const { execFileSync } = await import('node:child_process');
    execFileSync('python3', ['-c', 'import sys,zipfile,json; z=zipfile.ZipFile(sys.argv[1]); assert z.read("evidence/artifacts/result.bin")==bytes([255,254,253]); assert "task/task.toml" in z.namelist(); assert json.loads(z.read("run.json"))["taskVersion"]["id"]==sys.argv[2]; assert z.read("evidence/console.log").endswith(b"[REDACTED]")', archive.path, version.id]);
  } finally { await archive.dispose(); }
  assert.equal(await fs.readFile(path.join(directory, 'console.log'), 'utf8'), large);
  run.status = 'running'; await assert.rejects(app.prepareDownload({ runId: run.id }), /运行结束/);
  run.status = 'passed';
  await fs.symlink('/etc/hosts', path.join(directory, 'artifacts/unsafe.txt'));
  await assert.rejects(app.prepareDownload({ runId: run.id, file: 'artifacts/unsafe.txt' }), /产物不存在/);
});

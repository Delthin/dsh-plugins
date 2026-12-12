import test from 'node:test';
import assert from 'node:assert/strict';
import { emptyInput, recordSchema } from '../core.js';
import { exampleCard } from '../catalog.js';
import { createCardService, formatSubmissionText } from '../service.js';

function harness(card, { failFirst = false, calls = {} } = {}) {
  const records = new Map();
  const delivered = [];
  let key, fail = failFirst;
  const deps = {
    table: { get: k => records.get(k), put: async (k, value) => { key = k; records.set(k, recordSchema.parse(value)); } },
    projection: { stateOf: () => ({ [card.id]: { card } }) },
    activity: { stateOf: () => ({ calls }) },
    prompt: async request => { if (fail) { fail = false; throw new Error('Lost reply'); } delivered.push(request); },
  };
  return { deps, records, delivered, key: () => key, agent: { id: 'one', session: {} }, service: createCardService(deps), setCard: next => { deps.projection.stateOf = () => ({ [next.id]: { card: next } }); } };
}
const submit = (card, input, extra = {}) => ({ action: 'submit', cardId: card.id, revision: card.revision, version: 0, input, requestId: crypto.randomUUID(), ...extra });
async function submissionText(card, input, options) {
  const h = harness(card, options);
  await h.service.operate(h.agent, submit(card, { ...emptyInput(), ...input }));
  return h.delivered[0].content[0].text;
}

test('pending submission rejects other windows save/submit and retries once with the original content', async () => {
  const card = { id: 'outing', kind: 'Selection', revision: 1, title: 'Choose', submitLabel: ' SuBmIt ', items: [{ id: 'park', title: 'Park' }], fields: [{ id: 'budget', label: 'Budget', type: 'number', required: true, min: 1 }] };
  const h = harness(card, { failFirst: true });
  const input10 = { ...emptyInput(), selected: ['park'], values: { budget: 10 } };
  const request = submit(card, input10);
  await assert.rejects(h.service.operate(h.agent, request), /Lost reply/);
  const stored = h.records.get(h.key());
  assert.equal(stored.request.status, 'pending');
  const other = createCardService(h.deps);
  await assert.rejects(other.operate(h.agent, { action: 'save', cardId: card.id, revision: 1, version: stored.version, input: { ...input10, values: { budget: 99 } } }), /pendingSubmission/);
  await assert.rejects(other.operate(h.agent, submit(card, input10, { version: stored.version })), /pendingSubmission/);
  const after = h.records.get(h.key());
  assert.equal(after.version, stored.version);
  assert.equal(after.input.values.budget, 10);
  assert.equal(after.request.input.values.budget, 10);
  assert.equal(after.request.text, stored.request.text);
  const results = await Promise.all([h.service.operate(h.agent, request), h.service.operate(h.agent, request)]);
  assert.equal(h.delivered.length, 1);
  assert.equal(h.delivered[0].requestId, request.requestId);
  const text = h.delivered[0].content[0].text;
  assert.equal(text, stored.request.text);
  assert.equal(text, 'For "Choose", I picked "Park".\n- Budget: 10\n\nPlease continue with this.');
  assert(results.every(result => result.request.status === 'accepted'));
  const saved = await h.service.operate(h.agent, { action: 'save', cardId: card.id, revision: 1, version: after.version, input: { ...input10, values: { budget: 20 } } });
  assert.equal(saved.input.values.budget, 20);
  assert.equal(h.records.get(h.key()).request.input.values.budget, 10);
});

test('a first submission without a request ID is rejected as invalid input', async () => {
  const card = exampleCard('Table');
  const h = harness(card);
  await assert.rejects(h.service.operate(h.agent, submit(card, emptyInput(), { requestId: undefined })), { message: 'invalidInput' });
  assert.equal(h.records.size, 0);
  assert.equal(h.delivered.length, 0);
});

test('a display revision cannot expose or retry a previous interactive draft', async () => {
  const interactive = exampleCard('Table');
  const h = harness(interactive, { failFirst: true });
  const request = submit(interactive, { ...emptyInput(), selected: ['meal'] });
  await assert.rejects(h.service.operate(h.agent, request), /Lost reply/);
  const { submitLabel, ...content } = interactive;
  h.setCard({ ...content, mode: 'display', revision: 2 });
  const read = await h.service.operate(h.agent, { action: 'read', cardId: content.id });
  assert.deepEqual(read.input, emptyInput());
  assert.equal(read.request, undefined);
  await assert.rejects(h.service.operate(h.agent, request), /readOnlyCard/);
  await assert.rejects(h.service.operate(h.agent, { ...request, action: 'save' }), /readOnlyCard/);
  assert.equal(h.delivered.length, 0);
  assert.equal(h.records.get(h.key()).request.status, 'pending');
});

test('Progress without submitLabel is read-only; read and the original pending retry stay available', async () => {
  const card = exampleCard('Progress');
  const h = harness(card);
  assert.equal((await h.service.operate(h.agent, { action: 'read', cardId: card.id })).card.kind, 'Progress');
  await assert.rejects(h.service.operate(h.agent, { action: 'save', cardId: card.id, revision: 1, version: 0, input: emptyInput() }), /readOnlyCard/);
  await assert.rejects(h.service.operate(h.agent, submit(card, emptyInput())), /readOnlyCard/);
  assert.equal(h.records.size, 0);
  const labelled = { ...card, id: 'progress-action', submitLabel: '继续' };
  const call = { status: 'running' };
  const p = harness(labelled, { failFirst: true, calls: { [labelled.stages[0].callIds[0]]: call } });
  const request = submit(labelled, emptyInput());
  await assert.rejects(p.service.operate(p.agent, request), /Lost reply/);
  const original = p.records.get(p.key()).request.text;
  call.status = 'error';
  p.setCard({ ...labelled, submitLabel: undefined });
  assert.equal((await p.service.operate(p.agent, request)).request.status, 'accepted');
  assert.equal(p.delivered.length, 1);
  assert.match(original, /调用中/);
  assert.equal(p.delivered[0].content[0].text, original);
  await assert.rejects(p.service.operate(p.agent, submit(labelled, emptyInput(), { version: 1 })), /readOnlyCard/);
});

test('Chinese Selection reads as a user request, using the selected description rather than its ID', async () => {
  const card = { id: 'weekend', kind: 'Selection', revision: 1, title: 'Weekend', submitLabel: '生成计划', items: [{ id: 'park-choice', title: 'Park', description: '适合散步看景' }] };
  const text = await submissionText(card, { selected: ['park-choice'] });
  assert.equal(text, '关于「Weekend」，我选「Park」。\n- 适合散步看景\n\n请按这个继续：生成计划。');
});

test('Comparison uses display labels and omits unavailable attributes', async () => {
  const example = exampleCard('Comparison');
  const card = { ...example, columns: [...example.columns, { id: 'storage', label: '存储' }] };
  assert.equal(await submissionText(card, { selected: ['b'] }),
    '关于「方案对比」，我选「方案 B」（月费：¥129 · 内存：32 GB）。\n\n请按这个方案继续。');
});

test('Form detects language from filled text and preserves multiline values, false, and zero', () => {
  const card = { kind: 'Form', title: 'Trip details', fields: [
    { id: 'notes', label: 'Notes' }, { id: 'pets', label: 'Pets' },
    { id: 'budget', label: 'Budget' }, { id: 'blank', label: 'Optional' },
  ] };
  const input = { ...emptyInput(), values: { notes: '先去博物馆\nThen walk to the park', pets: false, budget: 0, blank: ' \t' } };
  assert.equal(formatSubmissionText(card, input),
    '关于「Trip details」，我填好了以下信息：\n- Notes：先去博物馆\n  Then walk to the park\n- Pets：否\n- Budget：0\n\n请按这些信息继续。');
  assert.equal(formatSubmissionText(card, { ...input, values: { blank: ' \t' } }),
    'For "Trip details", I left the optional fields blank. Please continue with defaults.');
});

test('Confirmation preserves its action and receipt, and the directory distinguishes same-titled cards', async () => {
  const card = exampleCard('Confirmation');
  const other = { ...card, id: 'another-confirmation' };
  const h = harness(card);
  h.deps.projection.stateOf = () => ({ [card.id]: { card }, [other.id]: { card: other } });
  const request = submit(card, { ...emptyInput(), acknowledged: true });
  await h.service.operate(h.agent, request);
  const text = h.delivered[0].content[0].text;
  assert.match(text, /我已确认，请继续（开始生成）：/);
  assert.ok(text.includes(`- 操作对象：${card.target}\n- 影响：${card.impact}`));
  assert.ok(text.endsWith(`（回执编号：\`${request.requestId}\`）`));
  assert.ok(!text.includes(card.id));
  const repeated = await h.service.operate(h.agent, submit(card, request.input, { version: 1 }));
  assert.equal(repeated.request.id, request.requestId);
  assert.equal(h.delivered.length, 1);
  const { cards } = await h.service.operate(h.agent, { action: 'read' });
  assert.deepEqual(cards.map(({ id, requestId, requestStatus }) => [id, requestId, requestStatus]), [
    [card.id, request.requestId, 'accepted'], [other.id, undefined, undefined],
  ]);
  const otherSession = await h.service.operate({ ...h.agent, id: 'two' }, { action: 'read' });
  assert.ok(otherSession.cards.every(entry => entry.requestId === undefined && entry.requestStatus === undefined));
});

test('Sources normalizes spaces and escapes parentheses in Markdown link destinations', async () => {
  const card = { ...exampleCard('Sources'), sources: [
    { id: 'report', title: 'Annual report', url: 'https://example.org/Annual Report (2026).pdf', quote: 'Excerpt.' },
  ] };
  const text = await submissionText(card, { selected: ['report'] });
  assert.ok(text.includes('[Annual report](https://example.org/Annual%20Report%20\\(2026\\).pdf)'));
});

test('Table submission carries column definitions and the selected rows', async () => {
  const example = exampleCard('Table');
  const card = { ...example, rows: [...example.rows, { id: 'misc', cells: { name: '门票|预约\n含保险', cost: null } }] };
  const text = await submissionText(card, { selected: ['meal', 'misc'] });
  assert.match(text, /\| 项目 \| 预算（元） \|\n\| --- \| --- \|\n\| 餐饮 \| 80 \|\n\| 门票\\\|预约\\n含保险 \| — \|/);
  assert.doesNotMatch(text, /交通|transport|meal|misc/);
});

test('Trend submission carries selected series, actual range labels and cross-series point values', async () => {
  const example = exampleCard('Trend');
  const baseline = example.series[1];
  const card = { ...example, series: [example.series[0], {
    ...baseline, points: baseline.points.map((point, index) => ({ ...point, label: `基线第${index + 1}轮` })),
  }] };
  const text = await submissionText(card, { selected: ['two'], chart: { series: ['baseline'], from: 1, to: 2 } });
  assert.match(text, /显示范围：基线第2轮 → 基线第3轮\n- 显示系列：基线准确率（%）/);
  assert.match(text, /选中的数据点：\n- 基线第2轮：基线准确率：80%/);
  assert.match(text, /范围内的数据：\n- 基线第2轮：基线准确率：80%\n- 基线第3轮：基线准确率：86%/);
  assert.doesNotMatch(text, /第1轮|baseline/);
});

test('Bars submission follows the selected metric and default all-series table, never only the first series', async () => {
  const card = exampleCard('Bars');
  const picked = await submissionText(card, { selected: ['b'], chart: { series: ['latency'], from: 0, to: 1 } });
  assert.match(picked, /显示系列：耗时（秒）\n\n选中的数据点：\n- 方法 B：耗时：2\.6秒/);
  assert.doesNotMatch(picked, /准确率/);
  const all = await submissionText(card, { selected: ['a'] });
  assert.match(all, /显示范围：方法 A → 方法 B\n- 显示系列：准确率（%） · 耗时（秒）/);
  assert.match(all, /选中的数据点：\n- 方法 A：准确率：78% · 耗时：1\.2秒/);
  assert.match(all, /范围内的数据：\n- 方法 A：准确率：78% · 耗时：1\.2秒\n- 方法 B：准确率：86% · 耗时：2\.6秒/);
});

test('a narrower chart cannot submit a hidden point, even from a previously saved draft', async () => {
  for (const kind of ['Trend', 'Bars']) {
    const card = exampleCard(kind);
    const h = harness(card);
    const old = card.series[0].points[0];
    const input = { ...emptyInput(), selected: [old.id], chart: { series: [card.series[0].id], from: 1, to: 1 } };
    const saved = await h.service.operate(h.agent, { action: 'save', cardId: card.id, revision: 1, version: 0, input });
    const stale = await h.service.operate(h.agent, submit(card, input, { version: saved.version }));
    assert.equal(stale.errors?.selection, 'invalidSelection');
    assert.equal(h.delivered.length, 0);
    const restored = await h.service.operate(h.agent, { action: 'read', cardId: card.id });
    assert.deepEqual(restored.input.selected, []);
    await h.service.operate(h.agent, submit(card, restored.input, { version: restored.version }));
    const text = h.delivered[0].content[0].text;
    assert(text.includes(card.series[0].points[1].label));
    assert(!text.includes(old.label));
  }
});

test('long chart ranges list only the endpoints and selected points without exposing tools', async () => {
  const points = Array.from({ length: 13 }, (_, i) => ({ id: `point-${i}`, label: `Day ${i + 1}`, value: i + 1 }));
  const card = { ...exampleCard('Trend'), title: 'Daily intake', submitLabel: 'Analyze', series: [{ id: 'intake', label: 'Intake', unit: 'g', points }] };
  const text = await submissionText(card, { selected: ['point-6'] });
  assert.match(text, /Points in range:\n- Day 1: Intake: 1 g\n- Day 7: Intake: 7 g\n- Day 13: Intake: 13 g\n\nThere are 13 points in this range; only the endpoints and selected points are shown above\./);
  assert.doesNotMatch(text, /gen_card_read/);
});

test('Tradeoff submission carries criteria definitions and effective weights', async () => {
  const example = exampleCard('Tradeoff');
  const card = { ...example, criteria: [example.criteria[0], { ...example.criteria[1], label: '耗时', unit: '秒', direction: 'lower', min: 10 }] };
  const text = await submissionText(card, { selected: ['a'], weights: { quality: 30 } });
  assert.match(text, /我选「方法 A」/);
  assert.match(text, /指标与权重：\n- 质量分：30（0–100分，越高越好）\n- 耗时：30（10–100秒，越低越好）/);
  assert.match(text, /加权得分：\n- 方法 A：54\.1111\n- 方法 B：82\.7778$/m);
  const defaults = await submissionText(card, { selected: ['a'] });
  assert.match(defaults, /质量分：70（/);
});

test('Diff separates current annotations from historical anchors without dropping replies', async () => {
  const card = { ...exampleCard('Diff'), path: 'src/config.js' };
  const active = { id: 'a1', side: 'after', line: 1, quote: 'const timeout = 5000;', text: 'Keep this value.', resolved: true, replies: ['Agreed.'] };
  const stale = { id: 'a2', side: 'after', line: 1, quote: active.quote, text: 'Needs relocation.', resolved: false, replies: ['Find the original edit.'], stale: true };
  const mismatch = { id: 'a3', side: 'before', line: 1, quote: 'const timeout = 9999;', text: 'Check the removed value.', resolved: false, replies: [] };
  const text = await submissionText(card, { annotations: [stale, active, mismatch] });
  const [current, historical] = text.split('以下批注对应的原文有改动，原行号和引用仅供参考：');
  assert.match(current, /文件：src\/config\.js/);
  assert.match(current, /当前批注：\n- 新第 1 行 \[已处理\]\n  > const timeout = 5000;\n\n  Keep this value\.\n  - 回复：Agreed\./);
  assert.match(historical, /新第 1 行[\s\S]+Needs relocation\.[\s\S]+回复：Find the original edit\.[\s\S]+原第 1 行\n  > const timeout = 9999;[\s\S]+Check the removed value\./);
  assert.doesNotMatch(current, /Needs relocation|9999/);
});

test('deleting a trailing blank line leaves its Diff annotation unplaced on read and submission', async () => {
  const card = { ...exampleCard('Diff'), beforeText: 'A\n\n', afterText: 'A\n\n' };
  const h = harness(card);
  const input = { ...emptyInput(), annotations: [
    { id: 'blank-line', side: 'after', line: 2, quote: '', text: 'Keep this blank line.', resolved: false, replies: [] },
  ] };
  const saved = await h.service.operate(h.agent, { action: 'save', cardId: card.id, revision: card.revision, version: 0, input });
  assert.deepEqual(saved.staleAnnotations, []);
  const updated = { ...card, revision: 2, afterText: 'A\n' };
  h.setCard(updated);
  const read = await h.service.operate(h.agent, { action: 'read', cardId: card.id });
  assert.deepEqual(read.staleAnnotations, ['after:2']);
  assert.equal(read.input.annotations[0].stale, true);
  await h.service.operate(h.agent, submit(updated, input, { version: read.version }));
  const text = h.delivered[0].content[0].text;
  assert.match(text, /以下批注对应的原文有改动[^\n]+\n- 新第 2 行/);
  assert.doesNotMatch(text, /当前批注/);
});

test('Plan preserves the submitted order, edit state, and end-of-day time', async () => {
  const example = exampleCard('Plan');
  const card = { ...example, entries: example.entries.map(entry => entry.id === 'review' ? { ...entry, id: 'user-interview', title: '访谈' } : entry) };
  const entries = [
    { ...card.entries[0], confirmed: true },
    { ...card.entries[1], start: '10:30', duration: 30 },
    { id: 'user-walk', title: '散步', start: '23:45', duration: 15 },
  ];
  const text = await submissionText(card, { entries, edited: ['user-interview', 'user-walk'] });
  assert.match(text, /- 09:00–10:00（60分钟）阅读（已确认）\n- 10:30–11:00（30分钟）访谈（已修改）\n- 23:45–24:00（15分钟）散步（新增）/);
  assert.doesNotMatch(text, /user-walk|user-interview|讨论/);
});

test('Checklist reports top-level progress, nested completion, additions, and removals', async () => {
  const text = await submissionText(exampleCard('Checklist'), {
    checked: ['sources', 'sort'], removedTasks: ['check'], addedTasks: [{ id: 'user-notes', title: '补写笔记' }],
  });
  assert.match(text, /目前完成了 1\/3：/);
  assert.match(text, /- \[x\] 整理资料\n  - \[x\] 收集参考文献\n  - \[x\] 归类笔记\n- \[ \] 准备摘要\n- \[ \] 补写笔记（新增）/);
  assert.match(text, /\n已移除：核对数据\n/);
});

test('Progress reports observed call returns, failures, running and waiting without claiming business success', async () => {
  const card = { ...exampleCard('Progress'), title: 'Task progress', submitLabel: 'Continue', stages: [
    { id: 'inspect', title: 'Inspect files', callIds: ['call-1'] },
    { id: 'validate', title: 'Validate the data', callIds: ['call-2'] },
    { id: 'prepare', title: 'Prepare output', callIds: ['call-1', 'call-3'] },
    { id: 'review', title: 'Review output', callIds: ['call-4'] },
    { id: 'send', title: 'Send report', callIds: [] },
  ] };
  const calls = { 'call-1': { status: 'success', detail: 'Business validation did not pass' }, 'call-2': { status: 'error' }, 'call-3': { status: 'running' } };
  const text = await submissionText(card, {}, { calls });
  assert.match(text, /Inspect files: calls returned \(1\/1\)\n- Validate the data: call failed \(1\/1\)\n- Prepare output: running \(1\/2\)\n- Review output: waiting \(0\/1\)\n- Send report: waiting\n/);
  assert.doesNotMatch(text, /success|validation did not pass|call-\d/);
});

test('Results preserves observed row status without promoting a returned call to business success', async () => {
  const card = { ...exampleCard('Results'), rows: [
    { id: 'a', title: '资料 A', status: 'success', detail: '格式检查通过' },
    { id: 'b', title: '资料 B', status: 'success', callId: 'failed-call' },
    { id: 'c', title: '资料 C', callId: 'returned-call' },
  ] };
  const calls = { 'failed-call': { status: 'error' }, 'returned-call': { status: 'success' } };
  const text = await submissionText(card, { selected: ['a', 'b', 'c'] }, { calls });
  assert.match(text, /资料 A（成功） — 格式检查通过\n- 资料 B（需处理）\n- 资料 C（待确认）/);
});

for (const { card, selected, running, failed } of [
  { card: { ...exampleCard('Progress'), stages: [{ id: 'inspect', title: '检查资料', callIds: ['inspect-call'] }] }, selected: [], running: /调用中/, failed: /调用失败/ },
  { card: { ...exampleCard('Results'), rows: [{ id: 'result', title: '检查资料', callId: 'inspect-call' }] }, selected: ['result'], running: /待确认/, failed: /需处理/ },
]) {
  test(`${card.kind} resubmits changed call activity and deduplicates unchanged observations`, async () => {
    const actionCard = { ...card, submitLabel: ' 分析失败项 ' };
    const call = { status: 'running' };
    const h = harness(actionCard, { calls: { 'inspect-call': call } });
    const input = { ...emptyInput(), selected };
    const first = await h.service.operate(h.agent, submit(actionCard, input));
    assert.match(h.delivered[0].content[0].text, running);

    call.status = 'error';
    const request = submit(actionCard, input, { version: first.version });
    const second = await h.service.operate(h.agent, request);
    assert.equal(h.delivered.length, 2);
    assert.equal(h.delivered[1].requestId, request.requestId);
    assert.match(h.delivered[1].content[0].text, failed);
    assert.match(h.delivered[1].content[0].text, /：分析失败项。$/);

    await h.service.operate(h.agent, submit(actionCard, input, { version: second.version }));
    assert.equal(h.delivered.length, 2);
  });
}

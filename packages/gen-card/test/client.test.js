import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import React from 'react';
import { act, create } from 'react-test-renderer';
import { commandsFor, emptyRecord, KINDS, mergeInput, emptyInput } from '../core.js';

import { exampleCard } from '../catalog.js';
import { DISPLAY_KINDS, definitions } from '../registry.js';
import { createCardService } from '../service.js';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
let module;
globalThis.window = { __ModuleLoader__: { load: entry => { module = entry.factory(createRequire(import.meta.url)); } } };
await import('../client.js');
let openPath;
const desktopCalls = [];
const desktop = { canOpen: async () => ({ ok: true, value: true }), open: async request => { desktopCalls.push(request.path); return { ok: true }; } };
module.apply({
  effect() {}, get: key => key === 'remote.desktopFiles' ? desktop : undefined,
  slots: { inject: (_, fn) => fn(), register(slot) { if (slot.inject) openPath = slot.inject('test').openPath; } },
});
test('the host must allow desktop file access before GenCard opens a path', async () => {
  await openPath('/workspace/result.md');
  desktop.canOpen = async () => ({ ok: true, value: false });
  await assert.rejects(openPath('/workspace/denied.md'), /fileUnavailable/);
  assert.deepEqual(desktopCalls, ['/workspace/result.md']);
});
const card = { id: 'test', kind: 'Selection', revision: 1, title: 'Choose', items: [{ id: 'a', title: 'A' }, { id: 'b', title: 'B' }], fields: [{ id: 'budget', label: 'Budget', type: 'number', min: 1, required: true }] };
const code = card => commandsFor(card).map(command => JSON.stringify(command)).join('\n');

test('real X Card updates retain live field input and route submit only once', async () => {
  let renderer, submits = 0;
  let record = emptyRecord();
  let projection;
  const action = async request => {
    if (request.action === 'save') record = { version: record.version + 1, input: request.input };
    if (request.action === 'submit') { submits++; record = { ...record, input: request.input, request: { id: request.requestId, input: request.input, status: 'accepted' } }; }
    return record;
  };
  const props = { code: code(card), streaming: true, useProjection: () => projection, act: action, t: key => key };
  await act(async () => { renderer = create(React.createElement(module.Fence, props)); });
  await act(async () => { renderer.root.findAllByType('input').find(node => node.props.type === 'number').props.onChange({ target: { value: '750' } }); });
  await act(async () => { renderer.update(React.createElement(module.Fence, { ...props, code: code({ ...card, items: [...card.items, { id: 'c', title: 'C' }] }) })); });
  assert.equal(renderer.root.findAllByType('input').find(node => node.props.type === 'number').props.value, 750);
  projection = { test: { card, firstRevision: 1 } };
  await act(async () => { renderer.update(React.createElement(module.Fence, { ...props, streaming: false })); });
  await act(async () => { renderer.root.findAllByType('input').find(node => node.props.type === 'radio').props.onChange(); });
  const submit = renderer.root.findByType('form').props.onSubmit;
  await act(async () => { submit({ preventDefault() {}, currentTarget: { reportValidity: () => true } }); submit({ preventDefault() {}, currentTarget: { reportValidity: () => true } }); });
  assert.equal(submits, 1);
  assert.equal(record.input.values.budget, 750);
  await act(async () => { renderer.unmount(); });
});

test('every registered catalog kind mounts its actual content through the shipped fence', async () => {
  const cards = KINDS.map(exampleCard);
  for (const kind of DISPLAY_KINDS) {
    if (!definitions[kind].describe) continue;
    const { submitLabel, ...card } = exampleCard(kind);
    cards.push({ ...card, mode: 'display' });
  }
  for (const card of cards) {
    const { kind } = card;
    const display = card.mode === 'display' || !definitions[kind].describe || kind === 'Progress' && !card.submitLabel;
    const calls = [];
    const record = { ...emptyRecord(), input: mergeInput(card, emptyInput()).input };
    const expected = card.items?.[0]?.title ?? card.entries?.[0]?.title ?? card.target ?? card.criteria?.[0]?.label ?? card.tasks?.[0]?.title ?? card.claims?.[0]?.title ?? card.sources?.[0]?.title ?? card.stages?.[0]?.title ?? card.rows?.[0]?.title ?? card.series?.[0]?.label ?? card.beforeText?.trim() ?? card.beforeImage?.label ?? card.nodes?.[0]?.title ?? card.columns?.[0]?.label ?? card.fields?.[0]?.label
      ?? card.lead ?? card.facts?.[0]?.label ?? card.metrics?.[0]?.label ?? card.parts?.[0]?.label ?? card.events?.[0]?.title ?? card.steps?.[0]?.title ?? card.markers?.[0]?.title ?? card.images?.[0]?.label;
    let renderer;
    await act(async () => { renderer = create(React.createElement(module.Fence, { code: code(card), streaming: false, sessionId: 'catalog-test', useProjection: key => key === 'delthinGenCard' ? { [card.id]: { card, firstRevision: 1 } } : key === 'workingDirectory' ? '/workspace' : {}, act: async request => { calls.push(request); return record; }, t: key => key, openPath: async () => {} })); });
    assert.equal(renderer.root.findAllByType('form').length, display ? 0 : 1, kind);
    if (display) {
      assert.equal(renderer.root.findAll(node => ['input', 'select', 'textarea', 'footer'].includes(node.type)).length, 0, kind);
      assert.deepEqual(calls, [], `${kind} requested a draft`);
    }
    assert(JSON.stringify(renderer.toJSON()).includes(expected), `${kind} content is missing`);
    if (kind === 'Graph') {
      const svg = renderer.root.findAllByType('svg').find(node => node.props.role === 'group');
      assert.equal(svg.props.style.width, svg.props.width);
      assert.equal(svg.props.style.height, svg.props.height);
      assert.equal(svg.props.style.maxWidth, 'none');
      assert.equal(renderer.root.findAllByType('foreignObject').length, card.nodes.length);
    }
    await act(async () => renderer.unmount());
  }
});

test('only image blocks in the same session resolve, including uploads and tool output', async () => {
  const { imageProjection, listImages } = await import('../cards/attachments.js');
  const upload = { attachmentId: 'sha256:' + '1'.repeat(64), bytes: 800, width: 40, height: 60, mediaType: 'image/png' };
  const generated = { ...upload, attachmentId: 'sha256:' + '2'.repeat(64) };
  const start = imageProjection.apply({}, { type: 'user/message', seq: 0, data: { role: 'user', content: [{ type: 'image', attachment: upload }] } });
  const images = imageProjection.apply(start, { type: 'tool/result', seq: 1, data: { message: { role: 'tool', toolCallId: 'draw',
    content: [{ type: 'text', text: JSON.stringify(upload) }, { type: 'image', attachment: generated }] } } });
  const list = listImages(imageProjection.stateSchema.parse(images));
  assert.deepEqual(list.map(i => i.attachmentId), [upload.attachmentId, generated.attachmentId]);
  assert.equal(list[1].callId, 'draw');
  const card = { kind: 'Gallery', id: 'pictures', title: 'Album', revision: 1, images: list.map((img, i) => ({ id: `pic${i}`, alt: `picture ${i}`, url: img.attachmentId })) };
  const reads = [];
  const render = (sessionId, refs) => React.createElement(module.Fence, { code: code(card), sessionId, t: key => key, act: assert.fail,
    useProjection: key => key === 'delthinGenCard' ? { [card.id]: { card, firstRevision: 1 } } : key === 'delthinGenCardImages' ? refs : {},
    loadImage: async ref => { reads.push(ref); return 'blob:' + ref.attachmentId; } });
  let view;
  await act(async () => { view = create(render('here', images)); });
  try {
    await act(async () => view.root.findByProps({ 'aria-label': 'content_nextImage' }).props.onClick());
    assert.equal(view.root.findByType('a').props.href, 'blob:' + generated.attachmentId);
    reads.length = 0;
    await act(async () => view.update(render('elsewhere', {})));
    assert.deepEqual(reads, []);
    assert.equal(view.root.findAllByType('img').length, 0);
    assert(!JSON.stringify(view.toJSON()).includes('blob:'));
  } finally { await act(async () => view.unmount()); }
});

test('photo annotations disappear on a failed image and wait for the replacement to load', async () => {
  const original = exampleCard('AnnotatedImage');
  let current = original;
  const props = { code: code(original), streaming: false, sessionId: 'photo', t: key => key, act: assert.fail,
    useProjection: name => name === 'delthinGenCard' ? { [current.id]: { card: current, firstRevision: 1 } } : {} };
  let view;
  const render = () => React.createElement(module.Fence, props);
  await act(async () => { view = create(render()); });
  const pins = () => view.root.findAllByProps({ className: 'gcv-marker' });
  try {
    await act(async () => view.root.findByType('img').props.onLoad());
    await act(async () => pins()[0].props.onClick());
    assert.equal(pins()[0].props['aria-pressed'], true);
    current = { ...original, revision: 2, image: exampleCard('Article').cover };
    await act(async () => view.update(render()));
    assert.equal(pins().length, 0);
    await act(async () => view.root.findByType('img').props.onError());
    assert.equal(pins().length, 0);
    assert(JSON.stringify(view.toJSON()).includes(current.image.alt));
    current = { ...original, revision: 3 };
    await act(async () => view.update(render()));
    await act(async () => view.root.findByType('img').props.onLoad());
    assert.equal(pins().length, original.markers.length);
    assert(!pins().some(pin => pin.props['aria-pressed']));
  } finally { await act(async () => view.unmount()); }
});

const formCard = { id: 'draft', kind: 'Form', revision: 1, title: 'Budget', fields: [{ id: 'budget', label: 'Budget', type: 'number', min: 0, max: 100, required: true }, { id: 'note', label: 'Note', type: 'textarea' }] };
async function draftHarness(transport = action => action) {
  const rows = new Map(), prompts = [];
  const draft = { card: formCard, firstRevision: 1 };
  const service = createCardService({ table: { get: key => rows.get(key), put: async (key, value) => { rows.set(key, value); } }, projection: { stateOf: () => ({ draft }) }, activity: { stateOf: () => ({ calls: {} }) }, prompt: async request => { prompts.push(request.content[0].text); } });
  const agent = { id: 'draft-session', session: {} };
  const action = request => service.operate(agent, request);
  await action({ action: 'save', cardId: 'draft', revision: 1, version: 0, input: { ...emptyInput(), values: { budget: 10, note: 'old' } } });
  let renderer;
  const props = { code: code(formCard), streaming: false, sessionId: 'draft-session', useProjection: name => name === 'delthinGenCard' ? { draft } : {}, act: transport(action), t: key => key };
  await act(async () => { renderer = create(React.createElement(module.Fence, props)); });
  const revise = async card => {
    draft.card = card;
    await act(async () => renderer.update(React.createElement(module.Fence, props)));
  };
  const number = () => renderer.root.findAllByType('input').find(node => node.props.type === 'number');
  const edit = async value => { await act(async () => { number().props.onChange({ target: { value: String(value) } }); }); };
  const blur = () => renderer.root.findAllByType('div').find(node => node.props.onBlur).props.onBlur({ currentTarget: { contains: () => false }, relatedTarget: null });
  const submit = () => renderer.root.findByType('form').props.onSubmit({ preventDefault() {}, currentTarget: { reportValidity: () => true } });
  return { renderer, action, prompts, number, edit, blur, submit, revise };
}

test('reload merges independent window edits and blocks conflicting values until chosen', async () => {
  const h = await draftHarness();
  try {
    assert.equal(h.number().props.step, 'any');
    await h.edit(12.5);
    let other = await h.action({ action: 'read', cardId: 'draft' });
    await h.action({ action: 'save', cardId: 'draft', revision: 1, version: other.version, input: { ...other.input, values: { ...other.input.values, note: 'Other window' } } });
    await act(async () => { h.blur(); });
    await act(async () => { await h.renderer.root.findAllByType('button').find(node => node.props.children === 'reload').props.onClick(); });
    assert.equal(h.number().props.value, 12.5);
    assert.equal(h.renderer.root.findByType('textarea').props.value, 'Other window');
    await act(async () => { h.submit(); });
    assert.match(h.prompts[0], /^- Budget: 12\.5\n- Note: Other window$/m);
    await h.edit(20);
    other = await h.action({ action: 'read', cardId: 'draft' });
    await h.action({ action: 'save', cardId: 'draft', revision: 1, version: other.version, input: { ...other.input, values: { ...other.input.values, budget: 30 } } });
    await act(async () => { h.blur(); });
    await act(async () => { await h.renderer.root.findAllByType('button').find(node => node.props.children === 'reload').props.onClick(); });
    assert.equal(h.renderer.root.findByType('fieldset').props.disabled, true);
    assert.equal(h.renderer.root.findAllByType('button').find(node => node.props.type === 'submit').props.disabled, true);
    await act(async () => { h.renderer.root.findAllByType('button').find(node => node.props.children === 'keepLocal').props.onClick(); });
    await act(async () => { h.submit(); });
    assert.match(h.prompts[1], /^- Budget: 20\n- Note: Other window$/m);
  } finally { await act(async () => h.renderer.unmount()); }
});

test('fractional weights and a lower-is-better range agree with the score shown on the card', async () => {
  const source = exampleCard('Tradeoff');
  const card = { ...source, criteria: [
    { ...source.criteria[0], min: -1e308, max: 1e308, weight: 0.4 },
    { ...source.criteria[1], direction: 'lower', weight: 99.6 },
  ], items: [
    { id: 'a', title: 'A', metrics: { quality: 0, speed: 0 } },
    { id: 'b', title: 'B', metrics: { quality: 1e308, speed: 100 } },
  ] };
  let view;
  await act(async () => { view = create(React.createElement(module.Fence, { code: code(card), streaming: true, useProjection: () => undefined, t: key => key })); });
  try {
    const summary = view.root.findByProps({ className: 'gcd-balance-readout' });
    assert.deepEqual(summary.findAllByType('span').map(node => node.children.join('')), ['质量分 0.4%', '速度分 99.6%']);
    const scores = view.root.findAllByProps({ className: 'gcd-score' });
    assert.deepEqual(scores.map(node => node.findByType('strong').children.join('')), ['99.8', '0.4']);
  } finally { await act(async () => view.unmount()); }
});

test('a breakdown preserves cents at high totals and never gives a partial share 100%', async () => {
  const card = exampleCard('Breakdown');
  for (const [a, b, total, firstShare] of [[9999, 1, '10000', '99.99%'], [12345678901234.56, 0.01, '12345678901234.57', '>99.99%'], [0.1, 0.2, '0.3', '33.33%']]) {
    const parts = [{ id: 'a', label: 'Goods', value: a }, { id: 'b', label: 'Tax', value: b }];
    let view;
    await act(async () => { view = create(React.createElement(module.Fence, { code: code({ ...card, parts }), streaming: true, useProjection: () => undefined, t: key => key })); });
    try {
      assert.equal(view.root.findAllByType('strong')[0].children.join(''), total);
      assert.equal(view.root.findAllByType('li')[0].findAllByType('span').at(-1).children.join(''), firstShare);
    } finally { await act(async () => view.unmount()); }
  }
});

test('a revision during save cannot spend a click on the next revision of a budget', async () => {
  const gate = Promise.withResolvers();
  const h = await draftHarness(action => async request => {
    const reply = await action(request);
    if (request.action === 'save') await gate.promise;
    return reply;
  });
  try {
    await h.edit(80);
    await act(async () => h.submit());
    await h.revise({ ...formCard, revision: 2, fields: [{ ...formCard.fields[0], label: 'Budget (USD)' }, formCard.fields[1]] });
    await act(async () => gate.resolve());
    assert.deepEqual(h.prompts, []);
    await act(async () => h.submit());
    assert.equal(h.prompts.length, 1);
    assert.match(h.prompts[0], /Budget \(USD\): 80/);
  } finally { gate.resolve(); await act(async () => h.renderer.unmount()); }
});

test('a slow save sends only the in-flight and latest snapshot before submission', async () => {
  let release;
  const gate = new Promise(resolve => { release = resolve; });
  const saved = [];
  const h = await draftHarness(action => async request => {
    if (request.action === 'save') {
      saved.push(request.input.values.budget);
      if (saved.length === 1) await gate;
    }
    return action(request);
  });
  try {
    await h.edit(11);
    await act(async () => { h.blur(); });
    await h.edit(20);
    await act(async () => { h.blur(); });
    await h.edit(30);
    await act(async () => { h.blur(); h.submit(); });
    assert.deepEqual(saved, [11]);
    assert.equal(h.prompts.length, 0);
    await act(async () => { release(); });
    assert.deepEqual(saved, [11, 30]);
    assert.equal(h.prompts.length, 1);
    assert.match(h.prompts[0], /^- Budget: 30$/m);
    assert.equal((await h.action({ action: 'read', cardId: 'draft' })).input.values.budget, 30);
  } finally { release(); await act(async () => h.renderer.unmount()); }
});

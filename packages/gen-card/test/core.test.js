import test from 'node:test';
import assert from 'node:assert/strict';
import { cardSchema, commandsFor, emptyInput, foldCards, inputSchema, mergeInput, parseFence, reflow, validateInput, recordSchema } from '../core.js';
import { createCardService, activityProjection } from '../service.js';

const card = { id: 'outing', kind: 'Selection', revision: 1, title: 'Choose a place', items: [{ id: 'lake', title: 'Lake' }, { id: 'park', title: 'Park' }, { id: 'museum', title: 'Museum' }], fields: [{ id: 'budget', label: 'Budget', type: 'number', required: true, min: 1 }] };
const input = () => ({ ...emptyInput(), selected: ['park'], values: { budget: 500 } });
const fence = card => commandsFor(card).map(command => JSON.stringify(command)).join('\n');

test('complete streaming commands render before the tail; final data and unsafe fields are rejected', () => {
  const text = fence(card);
  assert.equal(parseFence(text + '\n{"version":', true).card.items.length, 3);
  assert.throws(() => parseFence(text + '\n{"version":'));
  assert.throws(() => parseFence(text.replace('delthin.gen-card.v1', 'https://evil.invalid/catalog')));
  assert.equal(cardSchema.safeParse({ ...card, script: 'alert(1)' }).success, false);
  assert.equal(cardSchema.safeParse({ ...card, items: [{ id: 'a', title: 'a', image: 'javascript:alert(1)' }] }).success, false);
  assert.equal(cardSchema.safeParse({ ...card, items: [card.items[0], card.items[0]] }).success, false);
});

test('activity snapshots send only current card references while gen_card_read keeps the complete call source', async () => {
  const message = (value, seq) => ({ type: 'assistant/message', seq, data: { message: { content: [{ type: 'text', text: '```gen-card\n' + fence(value) + '\n```' }] } } });
  const call = (callId, seq) => ({ type: 'tool/call', seq, data: { name: 'check', callId } });
  const result = { type: 'tool/result', seq: 2, data: { message: { toolCallId: 'first', content: [{ type: 'text', text: 'detail' }] } } };
  const progress = { id: 'p', revision: 1, title: 'Review', kind: 'Progress', stages: [{ id: 'check', title: 'Check', callIds: ['first'] }] };
  const { apply, init, stateSchema, wire } = activityProjection;
  let state = [call('first', 1), result, call('unused', 3)].reduce(apply, init());
  assert.deepEqual(wire.view(state), {});
  state = apply(state, message(progress, 4));
  assert.equal(wire.view(state).first.detail, 'detail');
  const next = { ...progress, revision: 2, stages: [{ ...progress.stages[0], callIds: ['later'] }] };
  state = [message(next, 5), message(progress, 6), call('later', 7)].reduce(apply, state);
  assert.deepEqual(Object.keys(wire.view(state)), ['later']);
  state = apply(state, message({ id: 'r', revision: 1, title: 'Test', kind: 'Results', rows: [{ id: 'one', title: 'First', callId: 'first' }] }, 8));
  const restored = stateSchema.parse(JSON.parse(JSON.stringify(state)));
  assert.deepEqual(wire.viewSchema.parse(wire.view(restored)), { later: state.calls.later, first: state.calls.first });
  const service = createCardService({ projection: { stateOf: () => ({}) }, activity: { stateOf: () => restored } });
  const read = await service.operate({ session: {} }, { action: 'read' });
  assert.deepEqual(read.observedCalls.map(c => c.id), ['later', 'unused', 'first']);
});

test('projection updates the original card and ignores stale revisions and unrelated events', () => {
  const event = (card, seq) => ({ type: 'assistant/message', seq, data: { message: { content: [{ type: 'text', text: '```gen-card\n' + fence(card) + '\n```' }] } } });
  const first = foldCards({}, event(card, 1));
  const second = foldCards(first, event({ ...card, revision: 2 }, 2));
  assert.equal(second.outing.firstRevision, 1);
  assert.equal(second.outing.card.revision, 2);
  assert.equal(foldCards(second, event(card, 3)), second);
  assert.equal(foldCards(second, { type: 'turn/end' }), second);
});

test('removed selections are reported while confirmed plans and user edits survive replacement', () => {
  const next = { ...card, items: card.items.filter(item => item.id !== 'park') };
  assert.deepEqual(mergeInput(next, input()).removed, ['park']);
  assert.deepEqual(mergeInput(next, input(), true).input.selected, ['park']);
  const plan = { id: 'day', kind: 'Plan', revision: 2, title: 'Day', entries: [{ id: 'b', title: 'Replacement', start: '10:00', duration: 30 }] };
  const state = { ...emptyInput(), entries: [{ id: 'a', title: 'Keep', start: '09:00', duration: 60, confirmed: true }, { id: 'b', title: 'Old', start: '10:00', duration: 60 }] };
  const result = mergeInput(plan, state).input;
  assert.equal(result.entries[0].title, 'Keep');
  assert.equal(result.entries[1].title, 'Replacement');
  state.edited = ['b'];
  assert.equal(mergeInput(plan, state).input.entries[1].title, 'Old');
  const flowed = reflow([{ id: 'a', title: 'A', start: '08:30', duration: 90 }, { id: 'b', title: 'B', start: '10:30', duration: 30 }]);
  assert.equal(flowed[1].start, '10:00');
  assert.deepEqual(validateInput(card, input()), {});
  assert.equal(validateInput(card, { ...input(), values: { budget: -1 } }).budget, 'range');
  assert.equal(validateInput(plan, { ...emptyInput(), entries: [{ id: 'a', title: 'A', start: '09:00', duration: 90 }, { id: 'b', title: 'B', start: '10:00', duration: 30 }] }).plan, 'overlap');
  assert.deepEqual(mergeInput({ ...card, fields: [] }, input()).removedFields, ['budget']);
  assert.deepEqual(mergeInput({ ...plan, entries: [{ id: 'new-b', title: 'New', start: '10:00', duration: 30 }] }, state).removedEntries, ['Old']);
});

test('model reordering survives merge; dropped confirmed and user entries keep real time slots; planOrder protects explicit order', () => {
  const entry = (id, start, duration, extra) => ({ id, title: id.toUpperCase(), start, duration, ...extra });
  const old = { id: 'day', kind: 'Plan', revision: 1, title: 'Day', entries: [entry('a', '09:00', 60), entry('b', '10:00', 30), entry('c', '10:30', 30)] };
  const reordered = { ...old, revision: 2, entries: [entry('c', '09:00', 30), entry('a', '09:30', 60), entry('b', '10:30', 30)] };
  const merged = mergeInput(reordered, { ...emptyInput(), entries: old.entries });
  assert.deepEqual(merged.input.entries.map(item => item.id), ['c', 'a', 'b']);
  assert.deepEqual(validateInput(reordered, merged.input), {});
  const replaced = { ...old, revision: 3, entries: [entry('x', '10:00', 30)] };
  const orphans = { ...emptyInput(), entries: [entry('a', '09:00', 60, { confirmed: true }), entry('user-b', '11:00', 30), entry('x', '10:00', 30)] };
  const orphanMerge = mergeInput(replaced, orphans);
  assert.deepEqual(orphanMerge.input.entries.map(item => item.id), ['a', 'x', 'user-b']);
  assert.deepEqual(orphanMerge.input.entries[0], entry('a', '09:00', 60, { confirmed: true }));
  assert.deepEqual(validateInput(replaced, orphanMerge.input), {});
  // A confirmed entry keeping its old time lands in its real slot, not the model's new position.
  const confirmedOld = { ...emptyInput(), entries: [entry('a', '09:00', 60, { confirmed: true }), entry('b', '10:00', 30)] };
  const movedModel = { ...old, revision: 5, entries: [entry('b', '10:00', 30), entry('a', '11:00', 60)] };
  const confirmedMerge = mergeInput(movedModel, confirmedOld);
  assert.deepEqual(confirmedMerge.input.entries.map(item => item.id), ['a', 'b']);
  assert.deepEqual(confirmedMerge.input.entries[0], entry('a', '09:00', 60, { confirmed: true }));
  assert.deepEqual(validateInput(movedModel, confirmedMerge.input), {});
  const model = { ...old, revision: 4, entries: [entry('a', '09:30', 30), entry('b', '09:00', 30), entry('c', '10:00', 30)] };
  const explicit = { ...emptyInput(), entries: [entry('a', '09:30', 30), entry('b', '09:00', 30)], planOrder: ['b', 'a', 'gone'] };
  const orderMerge = mergeInput(model, explicit);
  assert.deepEqual(orderMerge.input.entries.map(item => item.id), ['b', 'a', 'c']);
  assert.deepEqual(orderMerge.input.planOrder, ['b', 'a']);
  assert.deepEqual(validateInput(model, orderMerge.input), {});
  assert.equal(inputSchema.safeParse({ ...emptyInput(), planOrder: ['a', 'a'] }).success, false);
});

test('parseFence keeps invalidCard classification and reports bounded, located diagnostics', () => {
  const fenceOf = value => commandsFor(value).map(command => JSON.stringify(command)).join('\n');
  const wire = value => value.map(command => JSON.stringify(command)).join('\n');
  const detailsOf = code => {
    try { parseFence(code); } catch (error) { assert.equal(error.message, 'invalidCard'); return error.details; }
    assert.fail('expected invalidCard');
  };
  const badParent = { id: 'tree', kind: 'Tree', revision: 1, title: 'T', nodes: [{ id: 'a', title: 'A', parentId: 'missing' }] };
  const emptyChart = { id: 'cost', revision: 1, title: 'Cost', kind: 'Trend', series: [] };
  assert.equal(detailsOf(fenceOf(emptyChart)).issues[0].path, 'updateDataModel.value.series');
  const badImage = { ...card, items: [{ ...card.items[0], image: 'not a URL' }] };
  assert.equal(detailsOf(fenceOf(badImage)).issues[0].path, 'updateDataModel.value.items.0.image');
  const parent = detailsOf(fenceOf(badParent));
  assert.equal(parent.line, 3);
  assert.deepEqual(parent.issues[0], { path: 'updateDataModel.value.nodes.0.parentId', message: 'Node a references unknown parent missing' });
  const syntax = detailsOf(fenceOf(card) + '\n{"version":');
  assert.equal(syntax.line, 4);
  assert.equal(syntax.issues[0].path, '');
  assert.match(syntax.issues[0].message, /^Invalid JSON: /);
  const wrongSurface = structuredClone(commandsFor(card)); wrongSurface[2].updateDataModel.surfaceId = 'other';
  const surface = detailsOf(wire(wrongSurface));
  assert.equal(surface.line, 3);
  assert.equal(surface.issues[0].path, 'updateDataModel.surfaceId');
  const wrongId = structuredClone(commandsFor(card)); wrongId[2].updateDataModel.value = { ...card, id: 'other-id' };
  const identity = detailsOf(wire(wrongId));
  assert.equal(identity.line, 3);
  assert.equal(identity.issues[0].path, 'updateDataModel.value.id');
  const badRevision = structuredClone(commandsFor(card)); badRevision[2].updateDataModel.value = { ...card, revision: 'one' };
  const branch = detailsOf(wire(badRevision));
  assert.equal(branch.line, 3);
  assert(branch.issues.some(issue => issue.path === 'updateDataModel.value.revision'));
  const manyBad = structuredClone(commandsFor(card));
  manyBad[2].updateDataModel.value = { ...card, items: Array.from({ length: 10 }, (_, index) => ({ id: 'item' + index, title: 'T', image: 'javascript:alert(1)' })) };
  assert.equal(detailsOf(wire(manyBad)).issues.length, 8);
  assert.deepEqual(foldCards({}, { type: 'assistant/message', seq: 1, data: { message: { content: [{ type: 'text', text: '```gen-card\n{"version":\n```' }] } } }), {});
});

test('submission is session scoped, persisted before dispatch, deduplicated and safely retried after a lost reply', async () => {
  const records = new Map();
  let recordKey;
  let deliveries = 0, fail = true;
  const accepted = new Set();
  const dependencies = {
    table: { get: key => records.get(key), put: async (key, value) => { assert.match(key, /^[a-zA-Z0-9_-]+$/); recordKey = key; records.set(key, recordSchema.parse(value)); } },
    projection: { stateOf: () => ({ outing: { card } }) },
    activity: { stateOf: () => ({ calls: {} }) },
    prompt: async request => {
      assert.equal(records.get(recordKey).request.status, 'pending');
      if (!accepted.has(request.requestId)) { accepted.add(request.requestId); deliveries++; }
      if (fail) { fail = false; throw new Error('Lost reply'); }
    },
  };
  let service = createCardService(dependencies);
  const agent = { id: 'one', session: {} };
  const request = { action: 'submit', cardId: card.id, revision: 1, version: 0, input: input(), requestId: crypto.randomUUID() };
  await assert.rejects(service.operate(agent, request), /Lost reply/);
  assert.equal(records.get(recordKey).input.values.budget, 500);
  service = createCardService(dependencies);
  const results = await Promise.all([service.operate(agent, request), service.operate(agent, request)]);
  assert.equal(deliveries, 1);
  assert(results.every(result => result.request.status === 'accepted'));
  assert.equal((await service.operate({ id: 'two', session: {} }, { action: 'read', cardId: card.id })).version, 0);
  await assert.rejects(service.operate(agent, { ...request, action: 'save', version: 0 }), /draftChanged/);
  await assert.rejects(service.operate(agent, { ...request, requestId: crypto.randomUUID(), revision: 2 }), /cardChanged/);
  records.set(recordKey, { version: 1, cardRevision: 1, input: { ...emptyInput(), acknowledged: true } });
  dependencies.projection.stateOf = () => ({ outing: { card: { id: 'outing', kind: 'Confirmation', revision: 2, title: 'Confirm', target: 'New target', impact: 'New impact' } } });
  assert.equal((await service.operate(agent, { action: 'read', cardId: 'outing' })).input.acknowledged, false);
});

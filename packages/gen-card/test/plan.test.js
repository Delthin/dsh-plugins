import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import React from 'react';
import { act, create } from 'react-test-renderer';
import { commandsFor, emptyRecord } from '../core.js';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
let module;
globalThis.window = { __ModuleLoader__: { load: entry => { module = entry.factory(createRequire(import.meta.url)); } } };
await import('../client.js');
module.apply({ effect() {}, slots: { inject() {} } });
const plan = { id: 'day', kind: 'Plan', revision: 1, title: 'Day', entries: [{ id: 'a', title: 'First', start: '09:00', duration: 60 }, { id: 'b', title: 'Second', start: '10:00', duration: 30 }] };
const code = card => commandsFor(card).map(command => JSON.stringify(command)).join('\n');

test('invalid plan edits stay local; later revisions update the original mounted card', async () => {
  let renderer, reads = 0, submissions = 0;
  let projected = { day: { card: plan, firstRevision: 1 } };
  const action = async request => { if (request.action === 'read') reads++; if (request.action === 'submit') submissions++; return emptyRecord(); };
  const props = { sessionId: 'plan-session', code: code(plan), streaming: false, useProjection: () => projected, act: action, t: key => key };
  const view = extra => React.createElement(React.Fragment, null, React.createElement(module.Fence, { ...props, key: 'original' }), extra && React.createElement(module.Fence, { ...props, key: 'update', code: code(extra), streaming: true }));
  await act(async () => { renderer = create(view()); });
  const firstDuration = renderer.root.findAllByType('input').find(node => node.props['aria-label'] === 'duration First');
  await act(async () => { firstDuration.props.onChange({ target: { value: '' } }); });
  assert.equal(renderer.root.findAllByType('input').find(node => node.props['aria-label'] === 'start Second').props.value, '10:00');
  assert.equal(firstDuration.props.value, '');
  await act(async () => { renderer.root.findByType('form').props.onSubmit({ preventDefault() {}, currentTarget: { reportValidity: () => false } }); });
  assert.equal(submissions, 0);
  await act(async () => { firstDuration.props.onChange({ target: { value: '90' } }); });
  assert.equal(renderer.root.findAllByType('input').find(node => node.props['aria-label'] === 'start Second').props.value, '10:30');
  const updated = { ...plan, title: 'Updated day', revision: 2 };
  await act(async () => { renderer.update(view(updated)); });
  assert.equal(renderer.root.findAllByType('form').length, 1);
  projected = { day: { card: updated, firstRevision: 1 } };
  await act(async () => { renderer.update(view(updated)); });
  assert.equal(renderer.root.findByType('h3').children[0], 'Updated day');
  assert.equal(reads, 1);
  assert.equal(renderer.root.findAllByType('input').find(node => node.props['aria-label'] === 'duration First').props.value, '90');
  await act(async () => { renderer.unmount(); });
});

test('renaming, locking and adding preserve gaps, and reordering respects a fixed appointment', async () => {
  const day = { ...plan, entries: [...plan.entries, { id: 'c', title: 'Lunch', start: '12:00', duration: 45 }, { id: 'd', title: 'Train', start: '14:00', duration: 50 }] };
  const props = { code: code(day), streaming: true, useProjection: () => undefined, t: key => key };
  let view;
  await act(async () => { view = create(React.createElement(module.Fence, props)); });
  const control = label => view.root.findByProps({ 'aria-label': label });
  const times = () => view.root.findAllByType('input').filter(node => node.props.type === 'time').map(node => node.props.value);
  await act(async () => control('activity 1').findByType('input').props.onChange({ target: { value: 'Visit' } }));
  await act(async () => control('confirmTime Lunch').props.onChange({ target: { checked: true } }));
  await act(async () => control('down Visit').props.onClick());
  assert.equal(control('down Visit').props.disabled, true);
  assert.deepEqual(times(), ['09:00', '09:30', '12:00', '14:00']);
  await act(async () => view.root.findAllByType('button').find(node => node.props.children?.includes('add')).props.onClick());
  assert.deepEqual(times(), ['09:00', '09:30', '12:00', '14:00', '14:50']);
  await act(async () => control('removeActivity newActivity').props.onClick());
  assert.deepEqual(times(), ['09:00', '09:30', '12:00', '14:00']);
  await act(async () => view.unmount());
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
let module;
globalThis.window = { __ModuleLoader__: { load: entry => { module = entry.factory(createRequire(import.meta.url)); } } };
await import('../client.js');
const { mergeDraft, resolveDraftConflict, sameInput } = module;

const input = (values = {}, extra = {}) => ({ selected: [], values, entries: [], edited: [], acknowledged: false, ...extra });
test('reload preserves independent edits and requires an explicit choice for a shared field', () => {
  const base = input({ budget: 10, note: 'old' });
  const local = input({ budget: 12.5, note: 'old' });
  const remote = input({ budget: 10, note: 'remote note' });
  const independent = mergeDraft(base, local, remote);
  assert.deepEqual(independent.input.values, { budget: 12.5, note: 'remote note' });
  assert.deepEqual(independent.conflicts, []);
  const conflict = mergeDraft(base, local, input({ budget: 99, note: 'remote note' }));
  assert.deepEqual(conflict.conflicts.map(item => item.path), [['values', 'budget']]);
  assert.equal(resolveDraftConflict(conflict.input, conflict.conflicts[0], 'remote').values.budget, 99);
  assert.equal(resolveDraftConflict(conflict.input, conflict.conflicts[0], 'local').values.budget, 12.5);
  assert.equal(base.values.budget, 10);
  assert(sameInput({ b: 2, a: 1 }, { a: 1, b: 2 }));
});

test('reconciliation preserves edits to different items and detects deletion versus editing', () => {
  const a = { id: 'a', title: 'A', start: '09:00', duration: 30 };
  const b = { id: 'b', title: 'B', start: '10:00', duration: 30 };
  const base = input({}, { entries: [a, b] });
  const local = input({}, { entries: [{ ...a, title: 'My title' }, b] });
  const remote = input({}, { entries: [a, { ...b, duration: 45 }] });
  const result = mergeDraft(base, local, remote, { kind: 'Plan' });
  assert.deepEqual(result.input.entries, [{ ...a, title: 'My title' }, { ...b, duration: 45 }]);
  const checks = mergeDraft(input({}, { checked: ['a'] }), input({}, { checked: ['a', 'b'] }), input({}, { checked: [] }), { kind: 'Checklist' });
  assert.deepEqual(checks.input.checked, ['b']);
  assert.equal(result.conflicts.length, 0);
  const deletion = mergeDraft(base, input({}, { entries: [b] }), input({}, { entries: [{ ...a, title: 'Remote' }, b] }), { kind: 'Plan' });
  assert.deepEqual(deletion.conflicts[0].path, ['entries', 'a']);
  assert.equal(resolveDraftConflict(deletion.input, deletion.conflicts[0], 'remote').entries.find(entry => entry.id === 'a').title, 'Remote');
});

test('independent sparse weight overrides merge without capturing defaults', () => {
  const card = { kind: 'Tradeoff', criteria: [{ id: 'quality', weight: 70 }, { id: 'speed', weight: 30 }] };
  const result = mergeDraft(input(), input({}, { weights: { quality: 50 } }), input({}, { weights: { speed: 60 } }), card);
  assert.deepEqual(result.input.weights, { quality: 50, speed: 60 });
  assert.equal(result.conflicts.length, 0);
});

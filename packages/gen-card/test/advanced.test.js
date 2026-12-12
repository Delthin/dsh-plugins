import test from 'node:test';
import assert from 'node:assert/strict';
import { KINDS, cardSchema, commandsFor, emptyInput, mergeInput, parseFence, validateInput } from '../core.js';
import { exampleCard, cardSpecification } from '../catalog.js';
import { weightedScores, effectiveTasks, toggleTask, checklistProgress, diffRows, csvText, foldActivity, stageProgress } from '../cards/helpers.js';

test('all catalog examples use the canonical wire format and reject invalid references', () => {
  assert.equal(KINDS.length, 29);
  for (const kind of KINDS) {
    const card = cardSchema.parse(exampleCard(kind));
    assert.equal(parseFence(commandsFor(card).map(command => JSON.stringify(command)).join('\n')).card.kind, kind);
    assert.equal(cardSpecification(kind).schema.properties.kind.const, kind);
    const input = mergeInput(card, emptyInput()).input;
    assert.doesNotThrow(() => validateInput(card, input));
  }
  assert.equal(cardSchema.safeParse({ ...exampleCard('Tree'), nodes: [{ id: 'a', title: 'A', parentId: 'b' }, { id: 'b', title: 'B', parentId: 'a' }] }).success, false);
  assert.equal(cardSchema.safeParse({ ...exampleCard('Graph'), edges: [{ from: 'missing', to: 'entry' }] }).success, false);
  assert.equal(cardSchema.safeParse({ ...exampleCard('Evidence'), sources: [] }).success, false);
  assert.equal(cardSchema.safeParse({ ...exampleCard('Form'), id: 'toString' }).success, false);
  const trend = exampleCard('Trend'); trend.series = structuredClone(trend.series); trend.series[1].points.reverse();
  assert.equal(cardSchema.safeParse(trend).success, false);
});

test('display data rejects invalid denominators, misaligned cells and impossible schedules', () => {
  const parts = [{ id: 'one', label: 'A', value: 0 }];
  assert(!cardSchema.safeParse({ ...exampleCard('Breakdown'), parts }).success);
  const photo = exampleCard('AnnotatedImage');
  const [point] = photo.markers;
  for (const url of ['file:///private/photo.jpg', 'blob:local-image', 'sha256:incomplete']) {
    assert(!cardSchema.safeParse({ ...photo, image: { ...photo.image, url } }).success);
  }
  assert(!cardSchema.safeParse({ ...photo, markers: [{ ...point, xPct: 101 }] }).success);
  assert(!cardSchema.safeParse({ ...photo, markers: [point, { ...point, id: 'same-spot' }] }).success);
  const heatmap = exampleCard('Heatmap');
  const row = { ...heatmap.rows[0], cells: { ...heatmap.rows[0].cells, tue: 0, wed: null } };
  assert(cardSchema.safeParse({ ...heatmap, rows: [row] }).success);
  delete row.cells.wed; row.cells.other = 10;
  assert(!cardSchema.safeParse({ ...heatmap, rows: [row] }).success);
  const { submitLabel, ...plan } = exampleCard('Plan');
  assert(!cardSchema.safeParse({ ...plan, mode: 'display', entries: [{ ...plan.entries[0], start: '23:30' }] }).success);
});

test('weights, parent checkboxes, anchored comments and CSV exports keep their actual meaning', () => {
  assert.deepEqual(weightedScores(exampleCard('Tradeoff')).map(item => Number(item.score.toFixed(1))), [84.2, 72.6]);
  // Weights stay sparse across updates: only the touched key survives, and a retuned model default
  // for the untouched criterion reaches display and scoring instead of a frozen saved default.
  const tradeoff = exampleCard('Tradeoff');
  const retuned = { ...tradeoff, revision: 2, criteria: tradeoff.criteria.map(criterion => criterion.id === 'speed' ? { ...criterion, weight: 60 } : criterion) };
  const first = mergeInput(tradeoff, { ...emptyInput(), selected: ['a'], weights: { quality: 50 } });
  assert.deepEqual(first.input.weights, { quality: 50 });
  const second = mergeInput(retuned, first.input);
  assert.deepEqual(second.input.weights, { quality: 50 });
  assert.deepEqual(weightedScores(retuned, second.input.weights), weightedScores(retuned, { quality: 50, speed: 60 }));
  assert.deepEqual(validateInput(retuned, second.input), {});
  assert.deepEqual(mergeInput(tradeoff, { ...emptyInput(), weights: { quality: 50, gone: 10 } }).input.weights, { quality: 50 });
  const tasks = effectiveTasks(exampleCard('Checklist'), emptyInput());
  const checked = toggleTask(tasks, [], 'collect', true);
  const changedChecklist = { ...exampleCard('Checklist'), tasks: [{ id: 'a', title: 'Task A' }, { id: 'a1', title: 'New task', parentId: 'a' }] };
  const changedChecks = mergeInput(changedChecklist, { ...emptyInput(), checked: ['a', 'deleted'] });
  assert.deepEqual(changedChecks.input.checked, []);
  assert.deepEqual(changedChecks.removedChecks.map(check => check.reason), ['expanded', 'removed']);
  assert.equal(changedChecks.removedChecks[0].title, 'Task A');
  assert.equal(mergeInput(exampleCard('Trend'), emptyInput()).input.chart, undefined);
  assert.deepEqual(new Set(checked), new Set(['sources', 'sort']));
  assert.deepEqual(checklistProgress(tasks, checked), { total: 3, completed: 1 });
  assert.equal(checklistProgress(tasks, toggleTask(tasks, checked, 'sort', false)).completed, 0);
  const diff = exampleCard('Diff');
  const rows = diffRows(diff.beforeText, diff.afterText);
  assert.deepEqual(rows.map(row => row.kind), ['removed', 'added']);
  const input = { ...emptyInput(), annotations: [{ id: 'after-1', side: 'after', line: 1, quote: 'const timeout = 5000;', text: 'Check this value', resolved: true, replies: ['Will fix'] }] };
  assert.equal(mergeInput(diff, input).input.annotations.length, 1);
  // Inserting a line shifts the anchor: the annotation survives as stale with body, replies and state intact, and stays submittable.
  const inserted = { ...diff, afterText: 'const retry = true;\nconst timeout = 5000;\n' };
  const updated = mergeInput(inserted, input);
  assert.equal(updated.input.annotations.length, 1);
  assert.equal(updated.input.annotations[0].stale, true);
  assert.equal(updated.input.annotations[0].text, 'Check this value');
  assert.deepEqual(updated.input.annotations[0].replies, ['Will fix']);
  assert.equal(updated.input.annotations[0].resolved, true);
  assert.deepEqual(updated.staleAnnotations, ['after:1']);
  assert.deepEqual(validateInput(inserted, updated.input), {});
  // Explicit reattachment to the current line restores a placed annotation without changing its identity or thread.
  const rebound = { ...updated.input.annotations[0], side: 'after', line: 2, quote: 'const timeout = 5000;' };
  delete rebound.stale;
  const reattached = mergeInput(inserted, { ...emptyInput(), annotations: [rebound] });
  assert.equal(reattached.input.annotations[0].stale, undefined);
  assert.equal(reattached.input.annotations[0].id, 'after-1');
  assert.deepEqual(reattached.input.annotations[0].replies, ['Will fix']);
  assert.deepEqual(reattached.staleAnnotations, []);
  assert.deepEqual(validateInput(inserted, reattached.input), {});
  // A model revert that restores the quoted line clears staleness without user action.
  assert.equal(mergeInput(diff, updated.input).input.annotations[0].stale, undefined);
  assert.match(csvText([{ id: 'value', label: 'Value' }], [{ cells: { value: '=HYPERLINK("bad")' } }]), /'=/);
});

test('progress is derived from real call and result events, never from guessed IDs', () => {
  let activity = foldActivity({}, { type: 'tool/call', seq: 1, data: { callId: 'call-one', name: 'check' } });
  const stage = { callIds: ['call-one'] };
  assert.equal(stageProgress(stage, activity).status, 'running');
  activity = foldActivity(activity, { type: 'tool/result', seq: 2, data: { message: { toolCallId: 'call-one', isError: true, content: [{ type: 'text', text: 'Failed validation' }] } } });
  assert.deepEqual({ ...stageProgress(stage, activity), calls: undefined }, { total: 1, completed: 1, status: 'error', calls: undefined });
  assert.equal(stageProgress({ callIds: ['unknown'] }, activity).completed, 0);
  assert.equal(stageProgress({ callIds: ['toString'] }, activity).status, 'pending');
});

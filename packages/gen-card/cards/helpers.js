// UI/host helper façade. Re-exports the domain helpers from their owning definition modules.
// Must not import registry or core; definition modules never import this file, so there is no cycle.
// selectionItems is intentionally not provided here: core derives selection from definition.selection.
export { splitTextLines } from './shared.js';
export { weightedScores } from './tradeoff.js';
export { effectiveTasks, taskLeaves, toggleTask, checklistProgress } from './checklist.js';
export { diffRows, annotationPlaced } from './diff.js';
export { csvText } from './table.js';
export { stageProgress, activitySchema, foldActivity } from './progress.js';

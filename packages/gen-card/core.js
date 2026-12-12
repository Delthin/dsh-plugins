import { z } from 'zod';
import { cardSchema, inputSchema, KINDS, getDefinition } from './registry.js';
import { id, emptyInput, emptyRecord, reflow } from './cards/shared.js';

export { cardSchema, inputSchema, KINDS, emptyInput, emptyRecord, reflow };
export const CATALOG = 'delthin.gen-card.v1';
export const recordSchema = z.strictObject({
  version: z.number().int().nonnegative(), cardRevision: z.number().int().nonnegative(), input: inputSchema,
  request: z.strictObject({ id: z.string().min(1).max(120), revision: z.number().int().positive(), input: inputSchema, text: z.string(), status: z.enum(['pending', 'accepted']) }).optional(),
});

export function selectionItems(card) {
  return getDefinition(card.kind).selection?.(card) ?? [];
}
export function usesActivity(kind) {
  const definition = getDefinition(kind);
  return !!(definition.readData || definition.submissionCard);
}
export function isDisplayCard(card) {
  return card.mode === 'display' || !getDefinition(card.kind).describe;
}
export function isReadOnlyCard(card) {
  return isDisplayCard(card) || !!getDefinition(card.kind).readOnly?.(card);
}
export function mergeInput(card, input = emptyInput(), partial = false, previousRevision) {
  const valid = new Set(selectionItems(card).filter(item => !item.disabled).map(item => item.id));
  const removed = partial ? [] : input.selected.filter(key => !valid.has(key));
  const selected = partial ? input.selected : input.selected.filter(key => valid.has(key));
  const fields = new Map((card.fields ?? []).map(field => [field.id, field]));
  const values = Object.fromEntries(Object.entries(input.values).filter(([key, value]) => partial || fields.has(key) && (fields.get(key).type !== 'select' || fields.get(key).options.includes(value))));
  const removedFields = Object.keys(input.values).filter(key => !Object.hasOwn(values, key));
  const next = { ...input, selected, values };
  const merged = getDefinition(card.kind).merge?.(card, next, { partial, previousRevision }) ?? { input: next };
  return { removed, removedFields, removedEntries: [], staleAnnotations: [], removedChecks: [], ...merged };
}
export function validateInput(card, input) {
  if (!inputSchema.safeParse(input).success) return { input: 'invalidInput' };
  const errors = {};
  const valid = new Set(selectionItems(card).filter(item => !item.disabled).map(item => item.id));
  if (input.selected.some(key => !valid.has(key))) errors.selection = 'invalidSelection';
  const fields = new Set((card.fields ?? []).map(field => field.id));
  if (Object.keys(input.values).some(key => !fields.has(key))) errors.fields = 'invalidField';
  for (const field of card.fields ?? []) {
    const value = input.values[field.id];
    const missing = value === undefined || value === '' || typeof value === 'string' && !value.trim();
    if (field.required && (missing || field.type === 'checkbox' && value !== true)) { errors[field.id] = 'required'; continue; }
    if (missing) continue;
    if (field.type === 'number' && (typeof value !== 'number' || field.min !== undefined && value < field.min || field.max !== undefined && value > field.max)) errors[field.id] = 'range';
    else if (field.type === 'select' && !field.options.includes(value)) errors[field.id] = 'invalidField';
    else if (field.type === 'checkbox' && typeof value !== 'boolean') errors[field.id] = 'invalidField';
    else if (['text', 'textarea'].includes(field.type) && typeof value !== 'string') errors[field.id] = 'invalidField';
    else if (field.type === 'date' && (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value) || !Number.isFinite(Date.parse(value + 'T00:00:00Z')) || new Date(value + 'T00:00:00Z').toISOString().slice(0, 10) !== value)) errors[field.id] = 'invalidField';
  }
  return { ...errors, ...getDefinition(card.kind).validate?.(card, input) };
}

const rootSchema = z.strictObject({ id: z.literal('root'), component: z.enum(KINDS), card: z.strictObject({ path: z.literal('/card') }) });
const createSurfaceCommand = z.strictObject({ version: z.literal('v0.9'), createSurface: z.strictObject({ surfaceId: id, catalogId: z.literal(CATALOG) }) });
const updateComponentsCommand = z.strictObject({ version: z.literal('v0.9'), updateComponents: z.strictObject({ surfaceId: id, components: z.tuple([rootSchema]) }) });
const updateDataModelCommand = z.strictObject({ version: z.literal('v0.9'), updateDataModel: z.strictObject({ surfaceId: id, path: z.literal('/card'), value: cardSchema }) });
const commandSchema = z.union([createSurfaceCommand, updateComponentsCommand, updateDataModelCommand]);
const commandBranches = [['createSurface', createSurfaceCommand], ['updateComponents', updateComponentsCommand], ['updateDataModel', updateDataModelCommand]];
// invalidCard stays the classification message; details carries the located, bounded diagnostics.
function fenceError(line, issues) {
  const error = new Error('invalidCard');
  error.details = { line, issues: issues.slice(0, 8) };
  return error;
}
const zodIssues = error => error.issues.slice(0, 8).map(issue => ({ path: issue.path.join('.'), message: issue.message }));
export function commandsFor(card) {
  return [
    { version: 'v0.9', createSurface: { surfaceId: card.id, catalogId: CATALOG } },
    { version: 'v0.9', updateComponents: { surfaceId: card.id, components: [{ id: 'root', component: card.kind, card: { path: '/card' } }] } },
    { version: 'v0.9', updateDataModel: { surfaceId: card.id, path: '/card', value: card } },
  ];
}
export function parseFence(code, streaming = false) {
  if (code.length > 512 * 1024) throw new Error('cardTooLarge');
  const lines = code.split('\n');
  const commands = [];
  let surfaceId, kind, card, cardLine = 0;
  for (let index = 0; index < lines.length; index++) {
    if (!lines[index].trim()) continue;
    let raw;
    try { raw = JSON.parse(lines[index]); }
    catch (failure) {
      if (streaming && index === lines.length - 1) break;
      throw fenceError(index + 1, [{ path: '', message: `Invalid JSON: ${failure.message}`.slice(0, 240) }]);
    }
    const result = commandSchema.safeParse(raw);
    if (!result.success) {
      // Report the failing branch's own issues instead of the union's summary error.
      const branch = raw && typeof raw === 'object' && !Array.isArray(raw) ? commandBranches.find(([key]) => raw[key] !== undefined) : undefined;
      const issues = branch
        ? zodIssues(branch[1].safeParse(raw).error)
        : [{ path: '', message: raw && typeof raw === 'object' ? 'Command must contain createSurface, updateComponents or updateDataModel' : 'Command must be a JSON object' }];
      throw fenceError(index + 1, issues);
    }
    const command = result.data;
    const data = command.createSurface ?? command.updateComponents ?? command.updateDataModel;
    if (surfaceId && surfaceId !== data.surfaceId) throw fenceError(index + 1, [{ path: `${commandBranches.find(([key]) => command[key])[0]}.surfaceId`, message: `surfaceId must remain ${surfaceId}` }]);
    surfaceId = data.surfaceId;
    if (command.updateComponents) kind = data.components[0].component;
    if (command.updateDataModel) { card = data.value; cardLine = index + 1; }
    commands.push(command);
  }
  if (card && (card.id !== surfaceId || card.kind !== kind)) {
    const issues = [];
    if (card.id !== surfaceId) issues.push({ path: 'updateDataModel.value.id', message: `card.id must equal surfaceId ${surfaceId}` });
    if (card.kind !== kind) issues.push({ path: 'updateDataModel.value.kind', message: kind ? `card.kind must equal root component ${kind}` : 'Missing updateComponents command defining the root component' });
    throw fenceError(cardLine, issues);
  }
  if (!streaming && (!card || !commands[0]?.createSurface)) {
    const issues = [];
    if (!commands[0]?.createSurface) issues.push({ path: 'createSurface', message: 'The first command must be createSurface' });
    if (!card) issues.push({ path: 'updateDataModel', message: 'Missing updateDataModel command for /card' });
    throw fenceError(card ? 1 : lines.length, issues);
  }
  return { commands, card, surfaceId };
}

export function foldCards(state, event) {
  if (event.type !== 'assistant/message' || event.data.interrupted) return state;
  let next = state;
  for (const block of event.data.message.content) {
    if (block.type !== 'text') continue;
    for (const match of block.text.matchAll(/^```gen-card[^\S\n]*\n([\s\S]*?)^```[^\S\n]*$/gm)) {
      let card;
      try { card = parseFence(match[1]).card; } catch { continue; }
      const previous = Object.hasOwn(next, card.id) ? next[card.id] : undefined;
      if (previous && (previous.card.kind !== card.kind || previous.card.revision >= card.revision)) continue;
      if (next === state) next = { ...state };
      next[card.id] = { card, seq: event.seq, firstRevision: previous?.firstRevision ?? card.revision };
    }
  }
  return next;
}
export const projectionSchema = z.record(id, z.strictObject({ card: cardSchema, seq: z.number().int(), firstRevision: z.number().int().positive() }));

import { getDefinition } from '../registry.js';

// Three-way reconciliation of the last acknowledged input, local edits and a fresh read.
export function sameInput(a, b) {
  if (Object.is(a, b)) return true;
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  const keys = Object.keys(a);
  return keys.length === Object.keys(b).length && keys.every(key => Object.hasOwn(b, key) && sameInput(a[key], b[key]));
}

const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);

export function mergeDraft(base, local, remote, card) {
  const conflicts = [];
  const policy = card ? getDefinition(card.kind).draft : undefined;
  const defaults = policy?.defaults?.(card) ?? {};
  function merge(before, mine, theirs, path) {
    if (sameInput(mine, before)) return theirs;
    if (sameInput(theirs, before) || sameInput(mine, theirs)) return mine;
    if (path.length === 1 && policy?.keyed?.includes(path[0]) && Array.isArray(mine) && Array.isArray(theirs)) {
      const old = new Map((before ?? []).map(item => [item.id, item]));
      const left = new Map(mine.map(item => [item.id, item]));
      const right = new Map(theirs.map(item => [item.id, item]));
      return [...new Set([...right.keys(), ...left.keys()])]
        .map(id => merge(old.get(id), left.get(id), right.get(id), [...path, id]))
        .filter(item => item !== undefined);
    }
    if (path.length === 1 && policy?.sets?.includes(path[0]) && Array.isArray(mine) && Array.isArray(theirs)) {
      const old = new Set(before ?? []), left = new Set(mine), right = new Set(theirs);
      return [...new Set([...right, ...left])].filter(id => left.has(id) === old.has(id) ? right.has(id) : left.has(id));
    }
    if (object(mine) && object(theirs) && (before === undefined || object(before))) {
      const old = before ?? (path.length === 1 ? defaults[path[0]] : undefined) ?? {};
      const result = {};
      for (const key of new Set([...Object.keys(old), ...Object.keys(mine), ...Object.keys(theirs)])) {
        const value = merge(old[key], mine[key], theirs[key], [...path, key]);
        if (value !== undefined) result[key] = value;
      }
      return result;
    }
    conflicts.push({ path, local: mine, remote: theirs });
    return mine;
  }
  return { input: merge(base, local, remote, []), conflicts };
}

export function resolveDraftConflict(input, conflict, choice) {
  const next = structuredClone(input);
  let target = next;
  for (const key of conflict.path.slice(0, -1)) {
    target = Array.isArray(target) ? target.find(item => item.id === key) : target[key];
  }
  const key = conflict.path.at(-1);
  const value = conflict[choice];
  if (Array.isArray(target)) {
    const index = target.findIndex(item => item.id === key);
    if (value === undefined) { if (index >= 0) target.splice(index, 1); }
    else if (index < 0) target.push(value);
    else target[index] = value;
  } else if (value === undefined) delete target[key];
  else target[key] = value;
  return next;
}

export function conflictLabel(card, input, path, t) {
  const [group, id, field] = path;
  if (group === 'values') return card.fields?.find(item => item.id === id)?.label ?? id;
  if (group === 'weights') return card.criteria?.find(item => item.id === id)?.label ?? id;
  if (group === 'entries') {
    const title = input.entries.find(item => item.id === id)?.title ?? card.entries?.find(item => item.id === id)?.title ?? id;
    return field ? `${title} · ${t(field === 'title' ? 'activity' : field)}` : title;
  }
  return t(`conflict_${group}`);
}

export function conflictValue(value, t) {
  return value === undefined ? t('conflictDeleted') : typeof value === 'string' ? value : JSON.stringify(value, null, 2);
}

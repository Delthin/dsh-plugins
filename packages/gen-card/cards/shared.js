import { z } from 'zod';

// Atomic schemas and inner shapes shared by every card definition.
// This module must stay free of registry/core/React/DSH imports.
export const id = z.string().regex(/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,79}$/).refine(value => value !== 'prototype' && !Object.hasOwn(Object.prototype, value));
export const label = z.string().min(1).max(240);
export const text = z.string().max(4000);
export const httpsUrl = z.url().refine(value => {
  const url = URL.parse(value);
  return url?.protocol === 'https:' && !url.username && !url.password;
}, 'HTTPS URL without credentials required');
export const attachmentId = z.string().regex(/^sha256:[0-9a-f]{64}$/);
const imageUrl = z.union([httpsUrl, attachmentId]).describe('HTTPS image URL or exact attachmentId from gen_card_read().images in this session');
export const unique = values => new Set(values.map(value => value.id)).size === values.length;
export const list = (schema, max = 100) => z.array(schema).max(max).refine(unique, 'Duplicate ID');
export const scalar = z.union([text, z.number().finite(), z.boolean(), z.null()]);

const fieldBase = {
  id, label,
  required: z.boolean().optional(),
  min: z.number().finite().optional(), max: z.number().finite().optional(),
};
// select must carry non-empty options; expressing it as a discriminated union lets the published
// JSON Schema reject a select with missing/empty options instead of relying on a runtime refine.
export const field = z.discriminatedUnion('type', [
  z.strictObject({ ...fieldBase, type: z.literal('select'), options: z.array(label).min(1).max(30) }),
  z.strictObject({ ...fieldBase, type: z.enum(['text', 'textarea', 'number', 'date', 'checkbox']), options: z.array(label).max(30).optional() }),
]);
export const item = z.strictObject({
  id, title: label, description: text.optional(), attributes: z.record(id, text).optional(),
  image: imageUrl.optional(),
  imageAlt: label.optional(), disabled: z.boolean().optional(), metrics: z.record(id, z.number().finite()).optional(),
});
export const column = z.strictObject({ id, label, type: z.enum(['text', 'number']).optional() });
export const planItem = z.strictObject({ id, title: label, start: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/), duration: z.number().int().min(1).max(1440), confirmed: z.boolean().optional() });
export const node = z.strictObject({ id, title: label, parentId: id.optional(), description: text.optional(), attributes: z.record(id, text).optional(), path: z.string().min(1).max(1000).optional(), url: httpsUrl.optional() });
export const source = z.strictObject({ id, title: label, url: httpsUrl, quote: text, author: label.optional(), year: z.number().int().min(1000).max(3000).optional(), locator: label.optional(), relevance: text.optional() });
export const image = z.strictObject({ url: imageUrl, alt: label, label });
export const row = z.strictObject({ id, title: label.optional(), cells: z.record(id, scalar).optional(), status: z.enum(['success', 'error', 'pending']).optional(), detail: text.optional(), callId: z.string().min(1).max(200).optional() });
export const receipt = z.strictObject({ requestId: z.string().min(1).max(120), status: z.enum(['success', 'error']), text: label });

export const displayBase = { id, revision: z.number().int().positive(), title: label, description: text.optional() };
export const baseCard = {
  ...displayBase, submitLabel: label.optional(),
  fields: z.array(field).max(20).refine(unique, 'Duplicate field ID').optional(),
  receipt: receipt.optional(),
};

// Omitted mode retains each existing card's behavior, including Progress without a submit label.
export function displayable(shape) {
  return z.strictObject({ ...baseCard, ...shape, mode: z.enum(['display', 'interactive']).optional() }).superRefine((card, ctx) => {
    if (card.mode !== 'display') return;
    for (const key of ['fields', 'submitLabel', 'receipt']) {
      if (card[key] !== undefined) ctx.addIssue({ code: 'custom', path: [key], message: `Display cards cannot include ${key}` });
    }
  });
}

export const emptyInput = () => ({ selected: [], values: {}, entries: [], edited: [], acknowledged: false });
export const emptyRecord = () => ({ version: 0, cardRevision: 0, input: emptyInput() });

// Halving both endpoints keeps a finite interval even when max - min overflows.
export function position(value, min, max) {
  const width = max - min;
  if (!Number.isFinite(width)) return (value / 2 - min / 2) / (max / 2 - min / 2);
  return width ? (value - min) / width : 0;
}

export function shareLabel(share, partial) {
  const rounded = Math.round(share * 100) / 100;
  if (partial && rounded === 100) return '>99.99%';
  if (partial && !rounded) return '<0.01%';
  return `${rounded}%`;
}

export const minutes = time => Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
export const clock = minutes => `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
export function reflow(entries, from = 0) {
  const next = entries.slice();
  for (let index = from + 1; index < next.length && !next[index].confirmed; index++) {
    const previous = next[index - 1];
    const start = clock(Math.min(minutes(previous.start) + previous.duration, 1439));
    if (next[index].start !== start) next[index] = { ...next[index], start };
  }
  return next;
}

export const splitTextLines = text => text === '' ? [] : text.replace(/\n$/, '').split('\n');

export function hierarchyError(nodes) {
  const byId = new Map(nodes.map(node => [node.id, node]));
  for (let index = 0; index < nodes.length; index++) {
    const node = nodes[index];
    const seen = new Set([node.id]);
    let parent = node.parentId;
    while (parent) {
      if (!byId.has(parent)) return { message: `Node ${node.id} references unknown parent ${parent}`, index };
      if (seen.has(parent)) return { message: `Hierarchy cycle through node ${node.id}`, index };
      seen.add(parent); parent = byId.get(parent).parentId;
    }
  }
}

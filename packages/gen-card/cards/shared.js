import { z } from 'zod';

// Atomic schemas and inner shapes shared by every card definition.
// This module must stay free of registry/core/React/DSH imports.
export const id = z.string().regex(/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,79}$/).refine(value => value !== 'prototype' && !Object.hasOwn(Object.prototype, value));
export const label = z.string().min(1).max(240);
export const text = z.string().max(4000);
export const httpsUrl = z.url().refine(value => { const url = new URL(value); return url.protocol === 'https:' && !url.username && !url.password; }, 'HTTPS URL without credentials required');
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
  image: httpsUrl.optional(),
  imageAlt: label.optional(), disabled: z.boolean().optional(), metrics: z.record(id, z.number().finite()).optional(),
});
export const column = z.strictObject({ id, label, type: z.enum(['text', 'number']).optional() });
export const planItem = z.strictObject({ id, title: label, start: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/), duration: z.number().int().min(1).max(1440), confirmed: z.boolean().optional() });
export const node = z.strictObject({ id, title: label, parentId: id.optional(), description: text.optional(), attributes: z.record(id, text).optional(), path: z.string().min(1).max(1000).optional(), url: httpsUrl.optional() });
export const source = z.strictObject({ id, title: label, url: httpsUrl, quote: text, author: label.optional(), year: z.number().int().min(1000).max(3000).optional(), locator: label.optional(), relevance: text.optional() });
export const image = z.strictObject({ url: httpsUrl, alt: label, label });
export const row = z.strictObject({ id, title: label.optional(), cells: z.record(id, scalar).optional(), status: z.enum(['success', 'error', 'pending']).optional(), detail: text.optional(), callId: z.string().min(1).max(200).optional() });
export const receipt = z.strictObject({ requestId: z.string().min(1).max(120), status: z.enum(['success', 'error']), text: label });

// Root fields every kind accepts; kind schemas add their own properties on top.
export const baseCard = {
  id, revision: z.number().int().positive(), title: label,
  description: text.optional(), submitLabel: label.optional(),
  fields: z.array(field).max(20).refine(unique, 'Duplicate field ID').optional(),
  receipt: receipt.optional(),
};

export const emptyInput = () => ({ selected: [], values: {}, entries: [], edited: [], acknowledged: false });
export const emptyRecord = () => ({ version: 0, cardRevision: 0, input: emptyInput() });

export const minutes = time => Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
export const clock = minutes => `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
export function reflow(entries, from = 0) {
  return entries.map((entry, index, all) => {
    if (index <= from || entry.confirmed) return entry;
    const previous = all[index - 1];
    const start = minutes(previous.start) + previous.duration;
    const next = { ...entry, start: clock(Math.min(start, 1439)) };
    all[index] = next;
    return next;
  });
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

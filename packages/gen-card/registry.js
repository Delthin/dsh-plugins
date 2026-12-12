import { z } from 'zod';
import { id, planItem, text, unique } from './cards/shared.js';
import { definition as Selection } from './cards/selection.js';
import { definition as Form } from './cards/form.js';
import { definition as Media } from './cards/media.js';
import { definition as Comparison } from './cards/comparison.js';
import { definition as Plan } from './cards/plan.js';
import { definition as Confirmation } from './cards/confirmation.js';
import { definition as Tradeoff } from './cards/tradeoff.js';
import { definition as Checklist } from './cards/checklist.js';
import { definition as Evidence } from './cards/evidence.js';
import { definition as Sources } from './cards/sources.js';
import { definition as Progress } from './cards/progress.js';
import { definition as Results } from './cards/results.js';
import { definition as Trend } from './cards/trend.js';
import { definition as Bars } from './cards/bars.js';
import { definition as Diff } from './cards/diff.js';
import { definition as ImageCompare } from './cards/image-compare.js';
import { definition as Graph } from './cards/graph.js';
import { definition as Tree } from './cards/tree.js';
import { definition as Table } from './cards/table.js';
import { Summary, Facts, Metrics, Breakdown, Timeline, Heatmap, Article, IllustratedSteps, AnnotatedImage, Gallery } from './cards/display.js';

// Registration order is the public KINDS order; adding a kind means adding its definition module here.
export const definitions = {
  Selection, Form, Media, Comparison, Plan, Confirmation,
  Tradeoff, Checklist, Evidence, Sources, Progress, Results, Trend, Bars, Diff, ImageCompare, Graph, Tree, Table,
  Summary, Facts, Metrics, Breakdown, Timeline, Heatmap, Article, IllustratedSteps, AnnotatedImage, Gallery,
};
export const KINDS = Object.keys(definitions);
export const DISPLAY_KINDS = KINDS.filter(kind => definitions[kind].schema.shape.mode);
export const getDefinition = kind => {
  if (!Object.hasOwn(definitions, kind)) throw new Error('Unknown GenCard kind');
  return definitions[kind];
};

export const cardSchema = z.discriminatedUnion('kind', KINDS.map(kind => definitions[kind].schema));

// Required flat input shape stays identical for every kind; each definition contributes its own
// optional extensions through inputShape, so a new kind never edits this schema.
const commonInputShape = {
  selected: z.array(id).max(200),
  values: z.record(id, z.union([text, z.number().finite(), z.boolean()])),
  entries: z.array(planItem).max(40).refine(unique, 'Duplicate plan ID'),
  edited: z.array(id).max(40),
  acknowledged: z.boolean(),
};

// Registration is self-checking at load: the key must equal the schema's kind literal, a definition
// may not override a required common field, and two definitions may not claim the same extension key
// with different schemas (Trend/Bars sharing one chart schema object is accepted).
const extensionShape = {};
for (const kind of KINDS) {
  const definition = definitions[kind];
  if (definition.schema.shape.kind.value !== kind) throw new Error(`GenCard registration ${kind} does not match its schema kind literal`);
  for (const [key, schema] of Object.entries(definition.inputShape ?? {})) {
    if (Object.hasOwn(commonInputShape, key)) throw new Error(`GenCard inputShape ${key} overrides a required common field`);
    if (Object.hasOwn(extensionShape, key) && extensionShape[key] !== schema) throw new Error(`GenCard inputShape ${key} is claimed by multiple definitions`);
    extensionShape[key] = schema;
  }
}
export const inputSchema = z.strictObject({ ...commonInputShape, ...extensionShape });

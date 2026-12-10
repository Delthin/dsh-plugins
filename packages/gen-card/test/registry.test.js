import test from 'node:test';
import assert from 'node:assert/strict';
import { z } from 'zod';
import { definitions, KINDS, cardSchema, inputSchema } from '../registry.js';
import { exampleCard, cardSpecification } from '../catalog.js';
import { emptyInput, mergeInput, recordSchema } from '../core.js';

const existingKinds = ['Selection', 'Form', 'Media', 'Comparison', 'Plan', 'Confirmation', 'Tradeoff', 'Checklist', 'Evidence', 'Sources', 'Progress', 'Results', 'Trend', 'Bars', 'Diff', 'ImageCompare', 'Graph', 'Tree', 'Table'];

test('the registry is the contract for runtime schemas, model schemas and existing saved inputs', () => {
  for (const kind of existingKinds) assert(KINDS.includes(kind), `${kind} was removed`);
  for (const kind of KINDS) {
    const definition = definitions[kind];
    const example = exampleCard(kind);
    const specification = cardSpecification(kind);
    assert.equal(typeof definition.describe, 'function', kind);
    assert.equal(specification.purpose, definition.purpose);
    assert.deepEqual(specification.schema, z.toJSONSchema(definition.schema));
    assert.deepEqual(Reflect.ownKeys(specification.schema), Object.keys(specification.schema));
    assert(definition.schema.safeParse(example).success, kind);
    assert(cardSchema.safeParse(example).success, kind);
    assert(z.fromJSONSchema(specification.schema).safeParse(example).success, `${kind} advertised schema rejects its example`);
    const input = mergeInput(example, emptyInput()).input;
    assert(inputSchema.safeParse(input).success, `${kind} input`);
    assert(recordSchema.safeParse({ version: 0, cardRevision: 0, input }).success, `${kind} legacy record envelope`);
  }
  assert.deepEqual(inputSchema.parse(emptyInput()), emptyInput());
  for (const options of [undefined, []]) {
    const form = { ...exampleCard('Form'), fields: [{ id: 'choice', label: 'Choice', type: 'select', ...(options ? { options } : {}) }] };
    assert.equal(cardSchema.safeParse(form).success, false);
    assert.equal(z.fromJSONSchema(cardSpecification('Form').schema).safeParse(form).success, false);
  }
  const selection = { ...exampleCard('Selection'), items: [] };
  assert.equal(cardSchema.safeParse(selection).success, false);
  assert.equal(z.fromJSONSchema(cardSpecification('Selection').schema).safeParse(selection).success, false);
  const form = { ...exampleCard('Form'), series: exampleCard('Trend').series };
  assert.equal(cardSchema.safeParse(form).success, false);
  assert.equal(z.fromJSONSchema(cardSpecification('Form').schema).safeParse(form).success, false);
});

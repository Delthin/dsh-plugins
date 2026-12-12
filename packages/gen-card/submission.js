import { isReadOnlyCard } from './core.js';
import { getDefinition } from './registry.js';
import { createSubmissionContext } from './cards/submission-common.js';

export function formatSubmissionText(card, input, options = {}) {
  if (isReadOnlyCard(card)) throw new Error('readOnlyCard');
  const definition = getDefinition(card.kind);
  const selected = (definition.selection?.(card) ?? []).filter(item => input.selected.includes(item.id));
  const context = createSubmissionContext(card, input, { ...options, selected });
  return definition.describe(card, input, context);
}

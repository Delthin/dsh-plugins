import { getDefinition } from './registry.js';
import { createSubmissionContext } from './cards/submission-common.js';

export function formatSubmissionText(card, input, options = {}) {
  const definition = getDefinition(card.kind);
  const selected = (definition.selection?.(card) ?? []).filter(item => input.selected.includes(item.id));
  const context = createSubmissionContext(card, input, { ...options, selected });
  return definition.describe(card, input, context);
}

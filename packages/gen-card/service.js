import { isDeepStrictEqual } from 'node:util';
import { z } from 'zod';
import { emptyRecord, inputSchema, mergeInput, validateInput, isDisplayCard, isReadOnlyCard, usesActivity } from './core.js';
import { getDefinition } from './registry.js';
import { formatSubmissionText } from './submission.js';
export { formatSubmissionText };

const requestSchema = z.strictObject({
  action: z.enum(['read', 'save', 'submit']), cardId: z.string().regex(/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,79}$/).optional(),
  revision: z.number().int().positive().optional(), version: z.number().int().nonnegative().optional(),
  input: inputSchema.optional(), requestId: z.string().uuid().optional(),
});
const draftKey = (sessionId, cardId) => Buffer.from(JSON.stringify([sessionId, cardId])).toString('base64url');

export function createCardService({ table, projection, activity, prompt }) {
  const locks = new Map();
  async function operate(agent, raw, signal) {
    const request = requestSchema.parse(raw);
    if (!request.cardId) {
      if (request.action !== 'read') throw new Error('invalidInput');
      const cards = Object.values(projection.stateOf(agent.session)).map(({ card }) => {
        const { id, kind, title, revision } = card;
        const lastRequest = !isDisplayCard(card) && table.get(draftKey(agent.id, id))?.request;
        return { id, kind, title, revision, ...(lastRequest ? { requestId: lastRequest.id, requestStatus: lastRequest.status } : {}) };
      });
      const observedCalls = Object.values(activity.stateOf(agent.session)).sort((a, b) => b.seq - a.seq).slice(0, 30).map(({ id, name, status }) => ({ id, name, status }));
      return { cards, observedCalls };
    }
    const key = draftKey(agent.id, request.cardId);
    const previous = locks.get(key) ?? Promise.resolve();
    const work = previous.catch(() => {}).then(async () => {
      const cards = projection.stateOf(agent.session);
      const model = Object.hasOwn(cards, request.cardId) ? cards[request.cardId] : undefined;
      if (!model) throw new Error('cardUnavailable');
      const card = model.card;
      const definition = getDefinition(card.kind);
      const display = isDisplayCard(card);
      let record = display ? emptyRecord() : table.get(key) ?? emptyRecord();
      const current = () => {
        const merged = display ? { input: record.input } : mergeInput(card, record.input, false, record.cardRevision);
        const publicRequest = record.request && { id: record.request.id, revision: record.request.revision, input: record.request.input, status: record.request.status };
        return { version: record.version, cardRevision: record.cardRevision, ...merged, ...(publicRequest ? { request: publicRequest } : {}), card, ...definition.readData?.(card, merged.input, activity.stateOf(agent.session)) };
      };
      if (request.action === 'read') return current();
      if (request.action === 'submit' && request.requestId && record.request?.id === request.requestId) {
        if (record.request.status === 'accepted') return current();
        await deliver();
        return current();
      }
      // Only read and the original-requestId retry above proceed while a submission is pending; new save/submit must not overwrite it.
      if (record.request?.status === 'pending') throw new Error('pendingSubmission');
      if (isReadOnlyCard(card)) throw new Error('readOnlyCard');
      if (request.revision !== card.revision) throw new Error('cardChanged');
      if (request.version !== record.version) throw new Error('draftChanged');
      if (!request.input) throw new Error('invalidInput');
      const input = inputSchema.parse(request.input);
      if (request.action === 'save') {
        record = { ...record, version: record.version + 1, cardRevision: card.revision, input };
        await table.put(key, record);
        return current();
      }
      if (!request.requestId) throw new Error('invalidInput');
      const errors = validateInput(card, input);
      if (Object.keys(errors).length) return { ...current(), errors };
      const submissionCard = definition.submissionCard?.(card, activity.stateOf(agent.session)) ?? card;
      const text = formatSubmissionText(submissionCard, input, {
        requestId: request.requestId,
        ...definition.readData?.(card, input, activity.stateOf(agent.session)),
      });
      // Receipt IDs change on each new click; only activity-backed cards can change without a new revision or input.
      if (record.request?.revision === card.revision && isDeepStrictEqual(record.request.input, input)
          && (!usesActivity(card.kind) || record.request.text === text)) return current();
      record = { version: record.version + 1, cardRevision: card.revision, input, request: { id: request.requestId, revision: card.revision, input, text, status: 'pending' } };
      await table.put(key, record);
      await deliver();
      return current();
      async function deliver() {
        await prompt({ sessionId: agent.id, requestId: record.request.id, mode: 'queue', content: [{ type: 'text', text: record.request.text }] }, signal);
        record = { ...record, request: { ...record.request, status: 'accepted' } };
        await table.put(key, record);
      }
    });
    locks.set(key, work);
    try { return await work; }
    finally { if (locks.get(key) === work) locks.delete(key); }
  }
  return { operate, drain: () => Promise.allSettled([...locks.values()]) };
}

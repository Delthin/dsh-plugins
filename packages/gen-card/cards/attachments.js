import { z } from 'zod';
import { attachmentId } from './shared.js';

const dims = { width: z.number().int().positive(), height: z.number().int().positive() };
const attachment = z.object({
  attachmentId, mediaType: z.enum(['image/png', 'image/jpeg', 'image/webp', 'image/gif']),
  bytes: z.number().int().positive(), ...dims, name: z.string().optional(),
  originalDimensions: z.object(dims).optional(),
});
const images = z.record(attachmentId, z.strictObject({
  attachment, seq: z.number().int(), source: z.enum(['user', 'assistant', 'tool']), callId: z.string().optional(),
}));

// Replay only native image blocks. Neither tool text nor a card can grant access to a file.
export const imageProjection = {
  key: 'delthinGenCardImages', stateVersion: 1, stateSchema: images, init: () => ({}),
  apply(state, event) {
    if (!['user/message', 'assistant/message', 'tool/result'].includes(event.type)) return state;
    const message = event.type === 'user/message' ? event.data : event.data.message;
    let next = state;
    for (const block of message.content) {
      if (block.type !== 'image') continue;
      const parsed = attachment.safeParse(block.attachment);
      if (!parsed.success) continue;
      if (next === state) next = { ...state };
      next[parsed.data.attachmentId] = {
        attachment: parsed.data, seq: event.seq, source: message.role,
        ...(event.type === 'tool/result' ? { callId: message.toolCallId } : {}),
      };
    }
    return next;
  },
  wire: { summary: false, viewSchema: images, view: state => state },
};

export function listImages(state) {
  return Object.values(state).sort((a, b) => a.seq - b.seq).map(({ attachment, ...origin }) => {
    const { attachmentId, name, width, height } = attachment;
    return { attachmentId, ...(name ? { name } : {}), width, height, ...origin };
  });
}

import { installOrigins } from './origins.js';
import { installRegistryRoots } from './registry-support.js';
import { installPromptOrigins } from './prompt-origins.js';

export const name = 'tool-discovery-origins';
// Intentionally has no tools dependency: the tools entry waits for this service.
export function apply(ctx) {
  ctx.effect(() => installRegistryRoots(), 'tool-wrap:registry-roots');
  ctx.effect(() => installOrigins(), 'tool-discovery:registration-origins');
  ctx.provide('toolDiscoveryOriginsReady', true);
  ctx.effect(() => installPromptOrigins(), 'tool-discovery:prompt-origins');
  ctx.provide('toolDiscoveryPromptOriginsReady', true);
}

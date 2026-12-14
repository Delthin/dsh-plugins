import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

test('prepares on enable, reopens without replay, reconciles updates and filters a full page by workspace', { skip: Number(process.versions.node.split('.')[0]) < 24 && 'DSH alpha.4 requires Node 24' }, async t => {
  const { Context } = await import('@deepseek-ai/cordis');
  const { SessionStore } = await import('@deepseek-ai/dsh-session-store');
  const { default: Projections } = await import('@deepseek-ai/dsh-session-projection');
  const plugin = await import('./index.js');
  const dir = await mkdtemp(join(tmpdir(), 'search-index-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const ctx = new Context();
  new SessionStore(ctx);
  if (Projections.inject?.includes('sessionData')) await ctx.plugin((await import('@deepseek-ai/dsh-session-data-persisted')).default);
  new Projections(ctx);
  const rows = Array.from({ length: 105 }, (_, i) => ({ header: { id: `s${i}`, version: 4, createdAt: i, isSeeded: false, cwd: i === 0 ? '/other' : '/demo' }, revision: 'one' }));
  let reads = 0;
  let churn = false;
  ctx.provide('profileContext', { dir });
  ctx.provide('sessionPersistence', {
    async list() { if (churn) rows[1].revision += '!'; return structuredClone(rows); },
    async open(id, mode) {
      assert.equal(mode, 'read'); ++reads;
      const row = rows.find(item => item.header.id === id);
      const events = [{ type: 'user/message', surfaceOp: 'append', time: 1, seq: 0, data: { content: [{ type: 'text', text: row.revision }] } }];
      return { header: row.header, inheritedEventCount: 0, read: async () => ({ events }), close: async () => {} };
    },
  });
  const request = { query: 'one', sessionFilters: [{ kind: 'cwd', values: ['/demo'] }] };
  const first = ctx.plugin(plugin);
  try {
    await first.await();
    assert.equal(reads, rows.length);
    const page = await ctx.sessionQuery.searchSessions(request);
    assert.equal(page.items.length, 102);
    assert.ok(page.items.every(hit => hit.header.cwd === '/demo'));
    assert.equal(reads, rows.length);
  } finally { await first.dispose(); }
  const file = join(dir, 'cache/session-search-index/index.sqlite');
  if (process.platform !== 'win32') assert.equal((await stat(file)).mode & 0o777, 0o600);
  const again = ctx.plugin(plugin);
  try {
    await again.await();
    assert.equal(reads, rows.length);
    rows[1].revision = 'updated';
    const hits = await ctx.sessionQuery.searchEvents({ sessionId: 's1', query: 'updated' });
    assert.equal(hits.items.length, 1);
    assert.equal(reads, rows.length + 1);
    assert.equal((await ctx.sessionQuery.searchEvents({ sessionId: 's1', query: 'one' })).items.length, 0);
    let folds = 0;
    const live = { header: rows[1].header, id: 's1', inheritedEventCount: 0, seq: 1, snapshotEvents() {
      ++folds; return [{ type: 'user/message', surfaceOp: 'append', seq: 0, time: 1, data: { content: [{ type: 'text', text: 'live' }] } }];
    } };
    const detach = ctx.sessions.enter(live);
    try {
      churn = true;
      for (let i = 0; i < 2; i++) assert.equal((await ctx.sessionQuery.searchEvents({ sessionId: 's1', query: 'live' })).items.length, 1);
      assert.equal(folds, 1);
    } finally { detach(); }
  } finally { await again.dispose(); }
});

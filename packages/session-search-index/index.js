import { join, isAbsolute } from 'node:path';
import { isDeepStrictEqual } from 'node:util';
import { Service } from '@deepseek-ai/cordis';
import Engine, { SESSION_QUERY_SQLITE_SCHEMA_VERSION } from '@deepseek-ai/dsh-session-query-sqlite';
import { SessionQueryError, assertSessionHeadersCompatible, buildSessionEventSearchDocuments, readColdSessionLog } from '@deepseek-ai/dsh-session-query';

export const name = 'session-search-index';
export const inject = ['profileContext', 'sessions', 'sessionProjections', 'sessionPersistence'];

class IndexedSearch extends Engine {
  static inject = [...Engine.inject, 'sessionPersistence'];
  async [Service.init]() {
    await super[Service.init]();
    const db = this._requireDb();
    const source = this.ctx.sessionPersistence;
    const signal = this.controller.signal;
    // One committed session at a time: no corpus-sized heap or incomplete revision.
    await this._serialized(signal, async () => {
      const saved = db.prepare('SELECT revision FROM persisted_sessions WHERE id = ?');
      const advance = db.prepare('UPDATE search_state SET global_generation = global_generation + 1 WHERE singleton = 1 RETURNING global_generation');
      for (const { header, revision } of await source.list({ signal })) {
        signal.throwIfAborted();
        if (this.ctx.sessions.get(header.id) || saved.get(header.id)?.revision === revision) continue;
        const log = await readColdSessionLog(source, header.id, signal);
        signal.throwIfAborted();
        assertSessionHeadersCompatible(header, log.header);
        const documents = buildSessionEventSearchDocuments(header.id, log.events);
        db.exec('BEGIN IMMEDIATE');
        try {
          const generation = advance.get().global_generation;
          this._replacePersistedSession({ header: log.header, inheritedEventCount: log.inheritedEventCount, documents }, revision, generation);
          db.exec('COMMIT');
        } catch (error) {
          db.exec('ROLLBACK');
          throw error;
        }
      }
    });
  }

  controller = new AbortController();
  close() {
    this.controller.abort();
    return super.close();
  }

  liveIds = new WeakMap();
  nextLiveId = 0;

  async _observeStable(indexed, signal) {
    const binding = this._persistenceBinding;
    const source = binding.service;
    if (!source || (this._lastPersistenceIdentity !== undefined && this._lastPersistenceIdentity !== binding.identity)) return super._observeStable(indexed, signal);
    const cached = new Map();
    try {
      for (let attempt = 0; attempt < 2; attempt++) {
        signal?.throwIfAborted();
        const attached = new Set(this.ctx.sessions.list().map(session => session.id));
        const persisted = new Map();
        for (const { header, revision } of await source.list({ signal })) {
          const id = header.id;
          if (typeof revision !== 'string' || persisted.has(id)) throw new Error('Invalid session persistence inventory');
          const entry = { header, revision };
          persisted.set(id, entry);
          if (attached.has(id) || indexed.get(id)?.revision === revision) continue;
          const previous = cached.get(id);
          if (previous?.revision === revision && isDeepStrictEqual(previous.header, header)) {
            entry.loaded = previous.loaded;
          } else {
            const log = await readColdSessionLog(source, id, signal);
            assertSessionHeadersCompatible(header, log.header);
            entry.loaded = { header: log.header, inheritedEventCount: log.inheritedEventCount, documents: buildSessionEventSearchDocuments(id, log.events) };
            cached.set(id, entry);
          }
        }
        const after = await source.list({ signal });
        signal?.throwIfAborted();
        if (this._persistenceBinding !== binding) return super._observeStable(indexed, signal);
        if (after.length !== persisted.size || new Set(after.map(row => row.header.id)).size !== after.length || after.some(({ header, revision }) => {
          const before = persisted.get(header.id);
          return !before || !isDeepStrictEqual(before.header, header) || (!attached.has(header.id) && before.revision !== revision);
        })) continue;
        const sessions = this.ctx.sessions.list();
        if (sessions.length !== attached.size || sessions.some(s => !attached.has(s.id))) continue;
        const live = new Map();
        for (const session of sessions) {
          const { header, id, inheritedEventCount, seq } = session;
          if (persisted.has(id)) assertSessionHeadersCompatible(header, persisted.get(id).header);
          if (!this.liveIds.has(session)) this.liveIds.set(session, ++this.nextLiveId);
          // Append-only session plus its watermark identifies the exact immutable prefix.
          live.set(id, { header, inheritedEventCount, fingerprint: `${this.liveIds.get(session)}:${seq}`,
            get documents() { return buildSessionEventSearchDocuments(id, session.snapshotEvents(0, seq)); } });
        }
        return { persistenceBinding: binding, persisted, live };
      }
      throw new Error('Session inventory changed during both search observations');
    } catch (error) {
      signal?.throwIfAborted();
      if (error instanceof SessionQueryError) throw error;
      throw new SessionQueryError('Session search could not observe the persistence store', 'SESSION_QUERY_PERSISTENCE_FAILED', { cause: error });
    }
  }

  _deleteSession(source, id) {
    // The FTS session_id column is unindexed. Never scan it for an absent session.
    if (source === 'persisted' && !this._requireDb().prepare('SELECT 1 FROM persisted_sessions WHERE id = ?').get(id)) return;
    super._deleteSession(source, id);
  }
}

export async function apply(ctx) {
  const dir = ctx.profileContext.dir;
  if (!isAbsolute(dir)) throw new Error('Session search requires an absolute profile directory');
  if (SESSION_QUERY_SQLITE_SCHEMA_VERSION !== 8 || ['_replacePersistedSession', '_deleteSession', '_requireDb', '_serialized'].some(key => typeof Engine.prototype[key] !== 'function')) {
    throw new Error('Unsupported DSH search index writer; disable Session Search Index to use the stock provider');
  }
  // The native tools return 100 hits, exclude the caller, and need one extra hit to report truncation.
  await ctx.plugin(IndexedSearch, { path: join(dir, 'cache', name, 'index.sqlite'), openAt: 'startup', defaultLimit: 102, maxLimit: 102, persistedReadConcurrency: 2 }).await();
}

import { readFile } from 'node:fs/promises';

// Role snapshots own their tier, including old snapshots whose tier is Standard.
export async function readRoleTier(path, sessionId) {
  if (path === undefined || path === null || (typeof path === 'string' && !path.trim())) return undefined;
  let data;
  try { data = JSON.parse(await readFile(path, 'utf8')); }
  catch (error) { if (error.code === 'ENOENT') return undefined; throw error; }
  if (!Array.isArray(data.items)) throw new Error('角色快照格式错误');
  const run = data.items.find(item => item.sessionId === sessionId);
  return run ? { fast: run.selection?.fast === true, locked: true, source: 'role' } : undefined;
}

export function createTierState(table, roleTier) {
  let writes = Promise.resolve();
  const get = async sessionId => (await roleTier(sessionId)) ?? {
    fast: false, ...table.get(sessionId), locked: false, source: 'session',
  };
  const update = (sessionId, mutate) => {
    const operation = writes.then(async () => {
      const current = await get(sessionId);
      if (current.locked) throw new Error('角色档位固定在启动快照中，请在角色设置里修改新成员的 Fast 档位');
      const record = mutate({ fast: current.fast, ...(current.work && { work: current.work }) });
      await table.put(sessionId, record);
      return { ...record, locked: false, source: 'session' };
    });
    writes = operation.catch(() => {});
    return operation;
  };
  const set = (id, value) => update(id, current => {
    const fast = value === 'toggle' ? !current.fast : value;
    if (typeof fast !== 'boolean') throw new Error('fast 必须是布尔值');
    return { ...current, fast };
  });
  const setWork = (id, work) => update(id, ({ fast }) => work ? { fast, work } : { fast });
  return { get, set, setWork };
}

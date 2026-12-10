import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { apply } from '../index.js';
import { loadConfig, updateConfig } from '../lib/config.js';

test('fixed model settings reach the host request with the legacy stored shape', async (t) => {
  const root = await mkdtemp(join(tmpdir(), 'cardex-model-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const configPath = join(root, 'settings.json');
  const sessions = new Map();
  const calls = [];
  let handler;
  const ctx = {
    storageDomain: { open: async () => ({ table: () => ({ get: (id) => sessions.get(id), put: (id, value) => sessions.set(id, value) }), close() {} }) },
    effect: (fn) => fn(),
    commands: { register: (command) => { handler = command.handler; } },
    sessionQuery: {},
    llm: { prepareCall: async (request) => { calls.push(request); throw new Error('request captured'); } },
  };
  await apply(ctx, { configPath, directory: root, model: 'profile/default' });
  const agent = { id: 'session', status: 'idle', model: { current: () => ({ provider: 'live', model: 'other' }) } };
  const command = (rawInput) => handler({ agent, rawInput });
  const draft = { id: 'draft', directory: root, question: 'question', startedAt: new Date().toISOString(), startSeq: 0 };
  const prepared = { draftId: draft.id, recordId: 'record', messages: [{ role: 'user', text: 'question', timestamp: 1 }, { role: 'assistant', text: 'answer', timestamp: 2 }] };
  sessions.set(agent.id, { draft, prepared });

  assert.equal((await command('model fixed/vendor/model')).kind, 'success');
  assert.deepEqual(JSON.parse(await readFile(configPath, 'utf8')).model, { provider: 'fixed', id: 'vendor/model' });
  assert.match((await command('end')).text, /request captured/);
  assert.deepEqual(calls.pop(), { provider: 'fixed', model: 'vendor/model', maxTokens: 16000 });

  await writeFile(configPath, JSON.stringify({ version: 1, model: { provider: 'legacy', id: 'saved' } }));
  assert.match((await command('end')).text, /request captured/);
  assert.deepEqual(calls.pop(), { provider: 'legacy', model: 'saved', maxTokens: 16000 });
});

test('concurrent settings patches preserve both fields and failed updates do not block later saves',async t=>{
  const root=await mkdtemp(join(tmpdir(),'cardex-settings-'));t.after(()=>rm(root,{recursive:true,force:true}));
  const configPath=join(root,'settings.json');
  await Promise.all([updateConfig(configPath,{directory:join(root,'archive')}),updateConfig(join(root,'.','settings.json'),{model:{provider:'test',id:'model'}})]);
  const settings=await loadConfig(configPath);
  assert.equal(settings.directory,join(root,'archive'));assert.deepEqual(settings.model,{provider:'test',id:'model'});
  const before=await readFile(configPath,'utf8');
  await assert.rejects(updateConfig(configPath,{timeoutMs:1}),/timeoutMs/);
  assert.equal(await readFile(configPath,'utf8'),before);
  await updateConfig(configPath,{timeoutMs:5000});assert.equal((await loadConfig(configPath)).timeoutMs,5000);
});

test('cancelling a start during read or draft save leaves no draft and never queues a question',async t=>{
  const root=await mkdtemp(join(tmpdir(),'cardex-cancel-'));t.after(()=>rm(root,{recursive:true,force:true}));
  for(const phase of ['read','save']) {
    const controller=new AbortController(),sessions=new Map();let handler,queued=0;
    const ctx={storageDomain:{open:async()=>({table:()=>({get:id=>sessions.get(id),put:async(id,value)=>{sessions.set(id,value);if(phase==='save'&&value.draft)controller.abort();}}),close(){}})},effect:fn=>fn(),commands:{register:command=>{handler=command.handler;}},sessionQuery:{readSession:async()=>{if(phase==='read')controller.abort();return {events:[]};}}};
    await apply(ctx,{configPath:join(root,phase+'.json'),directory:join(root,phase)});
    const result=await handler({agent:{id:phase,status:'idle',followup:()=>{queued++;}},rawInput:'Synthetic question',signal:controller.signal});
    assert.equal(result.kind,'error');assert.equal(queued,0);assert.equal(sessions.get(phase)?.draft??null,null);
  }
});


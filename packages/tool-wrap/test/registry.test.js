import test from 'node:test';
import assert from 'node:assert/strict';
import {ToolRuntime} from '@deepseek-ai/dsh-tools';

test('native registry PTC keeps unwrap, policy and prompt-composition admission across v4 replay', async t => {
  if (typeof ToolRuntime.prototype.setRoot !== 'function') return t.skip('Requires the alpha.4 registry host');
  const {defineTool} = await import('@deepseek-ai/dsh-tools');
  await import("@deepseek-ai/dsh-agent-instructions");
  const {mkdtemp,writeFile,readFile} = await import('node:fs/promises');
  const {Context} = await import('@deepseek-ai/cordis');
  const {SystemPrompt,renderPrompt} = await import('@deepseek-ai/dsh-system-prompt');
  const {ToolStep, NativeToolRegistry} = await import('@deepseek-ai/dsh-tools/pipeline');
  const {PtcToolRegistry} = await import('@deepseek-ai/dsh-tool-registry-ptc');
  const {createScope} = await import('@deepseek-ai/dsh-scope');
  const {SessionProjectionRegistry} = await import('@deepseek-ai/dsh-session-projection');
  const {Session,SessionStore} = await import('@deepseek-ai/dsh-session-store');
  const {ArraySessionData} = await import('@deepseek-ai/dsh-session-data');
  const {buildSessionHeader,KNOWN_SESSION_EVENT_TYPES} = await import('@deepseek-ai/dsh-session');
  const {createUserMessage,createSystemMessage,createAssistantMessage} = await import('@deepseek-ai/dsh-llm');
  const {assertV4RowAdmission,assertReleasedV4Relationships} = await import('@deepseek-ai/dsh-session-format-v3-to-v4');
  const {LocalFileSystem} = await import('@deepseek-ai/dsh-fs-local');
  const {LocalSubprocessRuntime} = await import('@deepseek-ai/dsh-subprocess-local');
  const {LocalSandboxProvider} = await import('@deepseek-ai/dsh-sandbox-local');
  const {NodePtcRuntime} = await import('@deepseek-ai/dsh-ptc-runtime-node');
  const {AgentLoop} = await import('@deepseek-ai/dsh-agent-loop');
  const origins = await import('../origin-bootstrap.js');
  const plugin = await import('../index.js');
  const {sdkSchemas} = await import('../core.js');

const {join} = await import('node:path');
const {tmpdir} = await import('node:os');
const dir=await mkdtemp(join(process.env.DSH_TEST_TMP ?? tmpdir(), 'dsh-registry-test-'));
t.after(async()=>{const {rm}=await import('node:fs/promises');await rm(dir,{recursive:true});});
const config={version:3,enabled:true,groups:['fixture-plugin'],tools:[],exclude:[],descriptions:{}};
await writeFile(dir+'/tool-discovery.json',JSON.stringify(config));
await writeFile(dir+'/prompt-composition.json',JSON.stringify({version:1,enabled:true,order:[],sourceOrder:[],rules:{}}));
const ctx=new Context();
try {
ctx.provide('profileContext',{dir});ctx.provide('workingDirectory',{ensure:async()=>dir});
if (SessionProjectionRegistry.inject?.includes('sessionData')) await ctx.plugin((await import('@deepseek-ai/dsh-session-data-persisted')).default);
await ctx.plugin(origins);await ctx.plugin(SessionStore);await ctx.plugin(SessionProjectionRegistry);await ctx.plugin(SystemPrompt,{includeHarnessIdentity:false});new ToolRuntime(ctx);
ctx.provide('sandboxPolicy',{resolve:()=>({mode:'read-only',workspaceRoot:dir})});
await ctx.plugin(LocalFileSystem,{cwd:dir});await ctx.plugin(LocalSubprocessRuntime);await ctx.plugin(LocalSandboxProvider);
await ctx.plugin(NodePtcRuntime,{executionMode:'per-call',replScoped:false,timeoutMs:10000,maxTimeoutMs:15000});
assert.ok(ctx.get('ptcRuntime'));
const session=Session.fromData(new ArraySessionData({header:buildSessionHeader('alpha4-fixture'),events:[],inheritedEventCount:0}),{mode:'create'});
session.append('turn/start',{turn:1});session.append('step/start',{turn:1,step:1});
const agent={id:'fixture',session};const scope=createScope(ctx,agent);agent.ctx=scope.ctx;
await ctx.plugin({name:'fixture-provider',inject:['tools'],apply(c){c.fiber.entry={options:{name:'fixture-plugin'}};for(const name of ['sample_tool','secret_tool'])c.tools.register(defineTool({name,description:name+' full instructions',parameters:{input:{type:'string',required:true}},output:{schema:{type:'string'},render:(_a,value)=>[{type:'text',text:value}]},execute:async a=>a.input}));}});
agent.ctx.get('tools').restrict({deny:['secret_tool']});
const registry=new PtcToolRegistry(agent.ctx,{name:'run_code'});agent.ctx.get('tools').setRoot(registry);
agent.ctx.get('systemPrompt').section({name:'tools:ptc-only',order:100,text:({toolStep})=>registry.declaredBy(toolStep)?'ptc':''});
agent.ctx.get('systemPrompt').section({name:'tools:sdk',order:101,text:({toolStep})=>registry.declaredBy(toolStep)?registry.renderSdk(toolStep):'',interpolate:false});
await ctx.plugin(plugin);
assert.ok(ctx.get('toolWrapPromptComposition'),'plugin must mount');
assert.equal(ctx.get('systemPrompt').promptCompositionVersion,1);
const step=ToolStep.capture(ctx.get('tools'),agent);const assembly=await ctx.get('systemPrompt').assemble({scope:agent,toolStep:step,session});
assert.deepEqual(assembly.tools.map(t=>t.name),['run_code']);
const sdk=assembly.sections.find(s=>s.name==='tools:sdk').text;
assert.match(sdk,/unwrap/);assert.doesNotMatch(sdk,/sample_tool|secret_tool|discover_tools/);
const directory=assembly.sections.find(s=>s.name==='tool-discovery:directory').text;
assert.match(directory,/sample_tool/);assert.doesNotMatch(directory,/secret_tool/);
const runtime=ctx.get('toolWrapPromptComposition');
const message=createUserMessage({content:[{type:'text',text:'USER_KEEP'}],source:{kind:'user'}});
const plan=await runtime.admit({assembly,agent,messages:[message],toolStep:step,signal:new AbortController().signal});
assert.equal(plan.version,1);
for(const {message,intent} of ctx.get('systemPrompt').compositionSystemUpdates(session,plan,false,true,{turn:1,step:1})) session.append('system/message',{turn:1,step:1,message},intent);
let n=0;
async function execute(code){
 const call={type:'tool-call',id:'alpha4-'+(++n),name:'run_code',arguments:JSON.stringify({code:'console.log(JSON.stringify(await (async()=>{'+code+'})()));',description:'Harmless alpha.4 compatibility verification'})};
 session.append('assistant/message',{turn:1,step:1,message:createAssistantMessage({content:[call]}),stream:[]},{surfaceOp:'append'});
 const batch=await ctx.get('tools').execute({agent,toolStep:step,log:{turn:1,step:1},signal:new AbortController().signal,calls:[call]});
 const result=batch.results[0].result;assert.equal(result.isError,false,JSON.stringify(result));return result.value;
}
assert.deepEqual((await execute('return 1+1;')).logs, ['2\n']);
const loaded=await execute('return await tools.unwrap({plugin:"fixture-plugin",format:"schema"});');
assert.match(JSON.stringify(loaded),/sample_tool/);assert.doesNotMatch(JSON.stringify(loaded),/secret_tool/);
assert.match(JSON.stringify(await execute('return await tools.sample_tool({input:"passed"});')),/passed/);
const guard=ctx.get('tools').guard(e=>e.name==='sample_tool'?'fixture denied':undefined);
assert.match(JSON.stringify(await execute('try { await tools.sample_tool({input:"blocked"}); } catch(e) { return e.message; }')),/fixture denied/);guard();
const nativeAgent={id:'native'};nativeAgent.ctx=createScope(ctx,nativeAgent).ctx;nativeAgent.ctx.get('tools').setRoot(new NativeToolRegistry());
assert.ok(!ctx.get('tools').getAll(nativeAgent).some(t=>t.name==='unwrap'));
assert.ok(sdkSchemas(ctx.get('tools')).some(t=>t.name==='sample_tool'));
const loopUrl=import.meta.resolve('@deepseek-ai/dsh-agent-loop');
const loopSource=(await readFile(new URL(loopUrl),'utf8')).replace(/from "([^"]+)"/g,(_all,specifier)=>'from '+JSON.stringify(specifier.startsWith('.')?new URL(specifier,loopUrl).href:import.meta.resolve(specifier)))+'\nexport {ReactLoopAgent};';
const {ReactLoopAgent}=await import('data:text/javascript;base64,'+Buffer.from(loopSource).toString('base64'));
const stop = new Error('request captured before model call');
const driver = Object.assign(agent, {
  phase: {kind:'running',turn:1,step:1,abort:new AbortController()},
  loopCtx: {systemPrompt:ctx.get('systemPrompt')},
  runtimeContext: {project:()=>undefined},
  prepareRequest: async()=>({config:{}}),
  buildRequest: (_config,_prepared,tools)=>{assert.equal(tools,assembly.tools);throw stop;},
});
await assert.rejects(ReactLoopAgent.prototype.step.call(driver,{assembly,messages:[message],toolStep:step,selection:{provider:'fixture',model:'fixture'}}),error=>error===stop);
assert.ok(session.deriveMessages().some(m=>m.content.some(b=>b.text==='USER_KEEP')));
runtime.store.config.enabled=false;
assert.throws(()=>sdkSchemas(ctx.get('tools'),nativeAgent,step),/another agent/);
await assert.rejects(ReactLoopAgent.prototype.step.call(driver,{assembly,messages:[],toolStep:step,selection:{provider:'fixture',model:'fixture'}}),error=>error===stop);
for(const event of session.snapshotEvents()) assertV4RowAdmission(event);
assertReleasedV4Relationships({header:session.header,events:session.snapshotEvents(),inheritedEventCount:0},KNOWN_SESSION_EVENT_TYPES);
assert.ok(session.deriveMessages().some(m=>m.content.some(b=>b.text==='USER_KEEP')));
assert.ok(runtime.loadedPlugins(agent).has('fixture-plugin'));
const replay=Session.fromData(new ArraySessionData({header:session.header,events:[...session.snapshotEvents()],inheritedEventCount:0}),{mode:'restore'});
assert.deepEqual(replay.deriveMessages(),session.deriveMessages());
}finally{await ctx.fiber.dispose();}
});

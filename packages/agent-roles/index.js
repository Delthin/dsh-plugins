import { resolve } from 'node:path';
import { randomUUID } from 'node:crypto';
import { dshHomePath, expandHomePath } from '@deepseek-ai/dsh-home-paths';
import Schema from '@deepseek-ai/schemastery';
import { defineTool } from '@deepseek-ai/dsh-tools';
import { boundContextSummary, createUserMessage } from '@deepseek-ai/dsh-llm';
import { installRoleRuntime } from './runtime.js';
import { installRoleFallback, isFallbackContinuing } from './fallback.js';
import { skillDirectory, captureSkills, skillSection, skillEvidence } from './skills.js';
import { RoleStore, validateRole, hash, TOOLS } from './store.js';
export { roleTierForRun } from './store.js';

export const name='agent-roles';
export const inject=['agents','subagents','sessionQuery','systemPrompt','tools','llm','webServer','connection','sessions','skills','workingDirectory'];
const DEFAULT_FAST_PROVIDERS=[];
export const Config=Schema.object({
  dataDir:Schema.string().description("Role data directory; defaults to $DSH_HOME/agent-roles"),
  fastProviders:Schema.array(Schema.string()).default(DEFAULT_FAST_PROVIDERS).volatile(),
  delegationRules:Schema.array(Schema.object({
    leaderModel:Schema.string().required().description("主代理模型 ID（精确匹配，不区分供应商）"),
    denyModels:Schema.array(Schema.string()).required().description("禁止创建或继续联系的子代理模型 ID"),
  })).default([]).description("模型委派限制；默认不限制。可在多智能体 → 设置中编辑。").volatile(),
});
const PREFIX='agent-role-';
// Persisted native sessions retain their original provider identifier.
const LEGACY_PREFIX='pi-role-';
const output={schema:{type:'object',additionalProperties:true},render:(_args,value)=>[{type:'text',text:JSON.stringify(value)}]};
const text=blocks=>typeof blocks==='string'?blocks:(blocks??[]).filter(b=>b.type==='text').map(b=>b.text).join('\n');
export function roleSystem(role) {
  return role.prompt+'\n\n## DSH 团队协作\n'+
    '你在 DSH 原生 Agent Team 的独立成员会话中处理分配的任务，不继承主代理历史。不得递归委派。完成后直接返回结果，DSH 会把结果通知主代理；后续消息继续在本会话处理。'+
    (role.tools.length ? '使用分配给本角色的工具，遵守任务范围与授权。' : '本角色没有工具；主代理应直接提供正文、材料和必要技能要点，负责检索、落盘与验证。');
}
export async function modelDirectory(llm) {
  const results=await Promise.all(llm.listProviders().map(async provider=>{
    let timer;
    try {
      const models=await Promise.race([llm.listModels(provider.id),new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error('模型目录读取超时，请刷新重试')),10000);})]);
      return {models:models.map(model=>({...model,provider:provider.id})),errors:[]};
    } catch(error) {return {models:[],errors:[{provider:provider.id,error:String(error.message??error)}]};}
    finally {clearTimeout(timer);}
  }));
  return {models:results.flatMap(r=>r.models),errors:results.flatMap(r=>r.errors)};
}
function validateFastProvider(role,fastProviders) {
  if(role.fast===true && !fastProviders.includes(role.provider)) throw new Error('供应商不支持 Fast：'+role.provider+'；请关闭 Fast 或选择支持的供应商');
}
export async function validateModel(llm,role,signal,fastProviders=DEFAULT_FAST_PROVIDERS) {
  validateFastProvider(role,fastProviders);
  if(!llm.listProviders().some(p=>p.id===role.provider)) throw new Error('模型供应商未启用：'+role.provider);
  const models=await llm.listModels(role.provider);
  if(!models.some(m=>m.id===role.model)) throw new Error('模型不在 DSH 已配置清单中：'+role.provider+'/'+role.model);
  const info=await llm.resolveModelInfo(role.provider,role.model,signal);
  if(role.reasoningEffort && !(role.reasoningEffort==='off' && !info.reasoning) && !info.reasoning?.efforts.some(e=>e.id===role.reasoningEffort)) throw new Error('该模型不支持思考强度：'+role.reasoningEffort);
  return info;
}
// Omit effort when the configured model exposes no reasoning setting.
export function selectionFor(role,info,fastProviders=DEFAULT_FAST_PROVIDERS) {
  validateFastProvider(role,fastProviders);
  const reasoningEffort=role.reasoningEffort==='off' && !info.reasoning?'':role.reasoningEffort;
  return {provider:role.provider,model:role.model,...reasoningEffort?{reasoningEffort}:{},fast:role.fast===true};
}
export function roleModelChain(role) {return [role,...role.fallbacks??[]];}
export function assertFallbackHost(agent,role) {
  if(!role.fallbacks?.length)return;
  if(typeof agent?.model?.select!=='function'||typeof agent?.inbox?.append!=='function'||typeof agent?.inbox?.remove!=='function'||typeof agent?.followup!=='function')throw new Error('角色模型回退需要 DSH >=0.2.2-rc.2 的模型选择与原生 inbox API');
}
export async function validateModelChain(llm,role,signal,fastProviders=DEFAULT_FAST_PROVIDERS) {
  const selections=[];
  for(const candidate of roleModelChain(role)) {
    signal?.throwIfAborted();
    const info=await validateModel(llm,candidate,signal,fastProviders);
    signal?.throwIfAborted();
    selections.push(selectionFor(candidate,info,fastProviders));
  }
  return selections;
}
export function normalizeDelegationRules(value=[]) {
  if(!Array.isArray(value)||value.length>128) throw new Error('委派规则必须是数组，最多 128 条');
  const byLeader=new Map();
  const modelId=value=>{if(typeof value!=='string'||!value.trim()||value.length>256)throw new Error('模型 ID 必须为 1–256 字符的非空字符串');return value.trim();};
  for(const rule of value){
    if(!rule||typeof rule!=='object'||!Array.isArray(rule.denyModels)||rule.denyModels.length>128)throw new Error('每条规则须包含主模型和禁止模型列表（最多 128 个）');
    const leader=modelId(rule.leaderModel),targets=byLeader.get(leader)??new Set();
    for(const target of rule.denyModels)targets.add(modelId(target));
    byLeader.set(leader,targets);
  }
  return [...byLeader].filter(([,targets])=>targets.size).map(([leaderModel,targets])=>({leaderModel,denyModels:[...targets].sort()})).sort((a,b)=>a.leaderModel.localeCompare(b.leaderModel));
}
function settingsEntry(ctx){return ctx.configEditor?.entries().find(entry=>entry===ctx.fiber?.entry);}
export function delegationSettings(ctx,rules) {
  return {delegationRules:rules,settingsRevision:hash(JSON.stringify(normalizeDelegationRules(rules))),settingsWritable:!!settingsEntry(ctx)};
}
export async function saveDelegationSettings(ctx,revision,value) {
  const rules=normalizeDelegationRules(value),entry=settingsEntry(ctx);
  if(!entry)throw new Error('当前环境不支持在线保存插件配置，请编辑 profile 的 cordis.patch.yml');
  await ctx.configEditor.edit(entry,current=>{
    if(hash(JSON.stringify(normalizeDelegationRules(current.delegationRules)))!==revision)throw new Error('委派规则已被其他窗口修改，请刷新后重试');
    return {...current,delegationRules:rules};
  });
  return {saved:true};
}
export function delegationDenial(leaderModel,targetModel,rules=[]) {
  if(rules.some(rule=>rule.leaderModel===leaderModel && rule.denyModels.includes(targetModel))) return '委派限制：主代理 '+leaderModel+' 不允许调用 '+targetModel+' 子代理；请自行完成、选择允许的角色，或由用户切换主代理模型。';
}
function currentModel(agent) {
  return agent?.model?.current()?.model??agent?.session?.requestHeader()?.config.model??agent?.options?.model;
}
export async function apply(ctx,config) {
  const fastProviders=()=>config.fastProviders?.get?.()??config.fastProviders??DEFAULT_FAST_PROVIDERS;
  const delegationRules=()=>normalizeDelegationRules(config.delegationRules?.get?.()??config.delegationRules);
  delegationRules();
  // Loader commits volatile refs in place; direct Fiber updates supply fresh refs.
  ctx.on('internal/update',(next,resume)=>{
    if(next.dataDir!==config.dataDir)return resume();
    normalizeDelegationRules(next.delegationRules?.get?.()??next.delegationRules);
    config=next;
  });
  let configContext={};
  // Cordis dependencies are service-name maps, not required/optional groups.
  // A child injection enables settings when the optional native service exists.
  ctx.inject?.(['configEditor'],settings=>{
    const active={configEditor:settings.configEditor,fiber:ctx.fiber};
    configContext=active;
    settings.effect(()=>()=>{if(configContext===active)configContext={};});
  });
  const isRestricted=agent=>delegationRules().some(rule=>rule.leaderModel===currentModel(agent));
  function assertDelegation(parent,model) {
    const reason=delegationDenial(currentModel(parent),model,delegationRules());
    if(reason) throw new Error(reason);
  }
  const directory=config.dataDir?resolve(expandHomePath(config.dataDir)):dshHomePath('agent-roles');
  const store=new RoleStore(directory); await store.load([]);
  const providers=new Map(), installed=new Map(), liveRecords=new Map();
  function project(record,member) {
    const agent=ctx.agents.get(record.sessionId);
    const nativeStatus=agent?(agent.status==='running'?'running':'inactive'):record.status==='provisioning'?'provisioning':member?.activity??'inactive';
    const continuing=!!agent&&isFallbackContinuing(record);
    const failed=record.retry?.status!=='cancelled'&&(record.turnEndReason?.kind==='error'||record.status==='failed');
    const status=nativeStatus==='running'||agent?.status==='running'||continuing?'running':nativeStatus==='failed'||failed?'failed':nativeStatus==='provisioning'?'provisioning':'inactive';
    return {...record,nativeStatus,status,memberName:member?.path??member?.name??record.memberName};
  }
  const persist=record=>{ liveRecords.set(record.sessionId,record);Object.assign(record,project(record));return store.saveRun(record); };
  const observed=record=>{ liveRecords.set(record.sessionId,record);Object.assign(record,project(record));store.observeRun(record); };
  ctx.provide('roleTiers',Object.freeze({get(sessionId){
    const record=liveRecords.get(sessionId)??store.run(sessionId);
    return record?Object.freeze({fast:record.selection?.fast===true,locked:true,source:'role'}):undefined;
  }}));
  function release(disposers,errors=[]) {
    for(const dispose of disposers.splice(0).reverse())try{dispose();}catch(error){errors.push(error);}
    return errors;
  }
  function endTurn(record,reason) {
    record.turnEndReason=structuredClone(reason);
    if(reason.kind==='error'&&!isFallbackContinuing(record))record.error=reason.error.message;
  }
  // Own scoped effects before traversing existing agents, including failed mounts.
  ctx.effect(()=>async()=>{
    const errors=[],settling=[...installed.keys()].filter(agent=>['waiting','switching'].includes(liveRecords.get(agent.id)?.retry?.status)).map(agent=>({agent,from:agent.session.seq}));
    for(const ds of installed.values())release(ds,errors);
    installed.clear();release([...providers.values()],errors);providers.clear();
    // Aborting an owned wait finishes its native driver after root hooks unload.
    // Observe that final boundary before flushing; unrelated active calls keep running.
    for(const {agent,from} of settling) {
      try{await agent.whenIdle();}catch(error){errors.push(error);}
      const record=liveRecords.get(agent.id),end=agent.session.snapshotEvents(from).findLast(event=>event.type==='turn/end');
      if(record){if(end)endTurn(record,end.data.reason);observed(record);}
    }
    try{await store.flushRuns();}catch(error){errors.push(error);}
    if(errors.length)throw new AggregateError(errors,'角色插件清理失败');
  },'agent-roles:dispose');
  async function prepareRole(id,providerName,{sessionId,parent,cwd,signal}) {
    signal.throwIfAborted();
    const catalog=store.catalog, roleRevision=catalog.revision;
    const role=structuredClone(catalog.roles.find(r=>r.id===id));
    if(!role?.enabled) throw new Error('角色已停用或删除：'+id);
    assertFallbackHost(parent,role);
    for(const candidate of roleModelChain(role))assertDelegation(parent,candidate.model);
    const modelChain=await validateModelChain(ctx.llm,role,signal,fastProviders()); signal.throwIfAborted();
    const skillSnapshot=await captureSkills(ctx.skills,role.skills,{cwd,signal}); signal.throwIfAborted();
    for(const candidate of modelChain){assertDelegation(parent,candidate.model);validateFastProvider(candidate,fastProviders());}
    await persist({sessionId,parentSessionId:parent.id,teamProvider:providerName,role,skillSnapshot,modelChain,fallbackIndex:0,fallbackHistory:[],selection:structuredClone(modelChain[0]),roleRevision,createdAt:new Date().toISOString(),status:'provisioning',audit:{},output:''});
  }
  function registerProvider(id,prefix=PREFIX) {
    const providerName=prefix+id;
    if(providers.has(providerName)) return;
    const provider={name:providerName,continuable:true,inheritsParentContext:false,capabilities:{agentOptions:true,agentPreset:true,outputSchema:true,depthLimit:true},
      // DSH 0.2 prepares local members before creating their Agent.
      async prepareContinuable(request) {
        await prepareRole(id,providerName,request);
        return {};
      }};
    providers.set(providerName,ctx.subagents.registerProvider(provider));
  }
  for(const role of store.catalog.roles) registerProvider(role.id);
  for(const record of store.runs.items) registerProvider(record.role.id,record.teamProvider?.startsWith(PREFIX)?PREFIX:LEGACY_PREFIX);
  async function install(agent,source,signal) {
    if(installed.has(agent)) return;
    const disposers=[]; installed.set(agent,disposers);
    const add=dispose=>disposers.push(dispose);
    try {
    let snapshot=liveRecords.get(agent.id)??store.run(agent.id);
    const descriptor=!snapshot && agent.session?.snapshotEvents?.().find(event=>event.type==='subagent/descriptor'&&agent.session.isOwnSeq(event.seq))?.data;
    // DSH 0.3 announces a fresh child after assigning its descriptor and cwd,
    // before its first prompt. A resume must use the original snapshot.
    if(source==='startup'&&descriptor?.provider?.startsWith(PREFIX)) {
      const parent=ctx.agents.get(agent.session.header.parentSession);
      if(!parent || ctx.subagents.rootOf(parent)!==parent)throw new Error('仅主代理可分发角色');
      const cwd=await ctx.workingDirectory.ensure(agent,signal);
      await prepareRole(descriptor.provider.slice(PREFIX.length),descriptor.provider,{sessionId:agent.id,parent,cwd,signal});
      snapshot=liveRecords.get(agent.id);
    }
    if(snapshot) {
      const record=structuredClone(snapshot), role=record.role;
      // Legacy snapshots are normalized once; new snapshots retain their exact route.
      if(!record.selection) {
        const legacyRole={...role,fast:false};
        record.selection=selectionFor(legacyRole,await validateModel(ctx.llm,legacyRole,undefined,fastProviders()),fastProviders());
        await persist(record);
      }
      liveRecords.set(agent.id,record);
      const scoped=agent.ctx, allowed=new Set(role.tools);
      for(const dispose of await installRoleRuntime(agent,record.selection,allowed)) add(dispose);
      add(installRoleFallback(agent,record,{persist,observe:observed,assertCandidate:selection=>{
        const parent=ctx.agents.get(record.parentSessionId);
        if(!parent&&delegationRules().length)throw new Error('无法确认主代理当前模型，拒绝切换角色模型');
        assertDelegation(parent,selection.model);
        validateFastProvider(selection,fastProviders());
      },notify:notice=>{
        const parent=ctx.agents.get(record.parentSessionId);
        if(!parent)throw new Error('主代理当前未加载，模型切换通知未送达');
        const member=record.memberName??role.name;
        const state=notice.kind==='recovered'?'首选模型已恢复':notice.kind==='exhausted'?'模型调用链已耗尽':'模型已降级';
        const route=selection=>selection.provider+'/'+selection.model;
        const recovery=record.recovery?.status==='disabled'?'首选模型额度已耗尽，本成员停止自动回试；恢复额度后可创建新成员。':'首选模型恢复采用指数退避，当前等待档位为 '+Math.ceil(record.recovery?.delayMs/60_000)+' 分钟；在到期后的实际请求边界尝试，成功后另行通知。';
        const detail=notice.kind==='exhausted'?'本次执行已失败，请处理或重新分派。':notice.kind==='recovered'?'首选模型已成功响应，同一成员继续原任务。':'同一成员继续原任务。'+recovery;
        const message=createUserMessage({source:{kind:'agent-role-model',form:'notice',summary:boundContextSummary(member+'：'+state)},content:[{type:'text',text:'角色成员 '+member+'（'+role.name+'）'+state+'：'+route(notice.from)+' → '+route(notice.to)+'。原因 ['+notice.code+'] '+notice.reason+'。'+detail}]});
        parent.steer(message);
        return message.id;
      }}));
      // Remove native discovery as well as the tool schema; bodies come from the launch snapshot.
      if(scoped.tools.get('skill',agent)) add(scoped.tools.restrict({deny:['skill']}));
      add(scoped.systemPrompt.section({name:'agent-roles:skills',order:10310,text:skillSection(record.skillSnapshot),interpolate:false}));
      // The monotonic guard also covers scope-local Team tools and PTC dispatch.
      add(scoped.tools.guard(exec=>allowed.has(exec.name)?undefined:'角色 '+role.name+' 不允许工具 '+exec.name));
      // Tool schemas and execution are constrained by the scoped native executor and guard.
      add(scoped.systemPrompt.section({name:'agent-roles:role',order:10300,text:roleSystem(role),interpolate:false}));
      return;
    }
    if(descriptor&&[PREFIX,LEGACY_PREFIX].some(prefix=>descriptor.provider?.startsWith(prefix)))throw new Error('角色启动快照缺失，拒绝以主代理配置恢复成员');
    if(agent.session?.header?.origin==='subagent'||descriptor||ctx.subagents.rootOf(agent)!==agent)return;
    const messageTargets=new WeakMap();
    add(agent.ctx.on('tools/pre-execute',async(exec,next)=>{
      if(exec.name==='send_message'&&isRestricted(agent)) {
        const id=await ctx.subagents.resolveName(agent,exec.arguments.agent,exec.signal);
        if(id===agent.id)messageTargets.set(exec,{id});
        else {
          const member=(await ctx.subagents.listDescendants(agent.id,exec.signal)).find(member=>member.id===id&&member.kind==='child');
          if(!member)throw new Error('无法确认成员归属，当前委派策略禁止唤醒该成员。');
          messageTargets.set(exec,member);
        }
      }
      return next();
    },{prepend:true}));
    add(agent.ctx.tools.guard(exec=>{
      if(!isRestricted(agent))return;
      if(['spawn_teammate','subagent','subagent_fork'].includes(exec.name))return '当前主代理有模型委派限制，请使用 spawn_role，由角色配置校验目标模型。';
      if(exec.name!=='send_message')return;
      const member=messageTargets.get(exec);
      if(member?.id===agent.id)return;
      const record=member&&(liveRecords.get(member.id)??store.run(member.id));
      const model=member&&(record?.selection?.model??record?.role.model??currentModel(ctx.agents.get(member.id)));
      return model?delegationDenial(currentModel(agent),model,delegationRules()):'无法确认成员模型，当前委派策略禁止唤醒该成员。';
    }));
    const directoryText=(model=currentModel(agent))=>{
      const rules=delegationRules();
      const roles=store.catalog.roles.filter(r=>r.enabled && roleModelChain(r).every(candidate=>!delegationDenial(model,candidate.model,rules)));
      return '可用角色（DSH 原生 Agent Team）\n'+roles.map(r=>r.name+' — '+r.description+' ['+r.provider+'/'+r.model+'; '+(r.reasoningEffort||'模型默认')+'] 工具：'+(r.tools.length?r.tools.join(', '):'无；需提供完整材料')+(r.skills?.length?' 技能：'+r.skills.join(', '):'')).join('\n')+
        rules.filter(rule=>rule.leaderModel===model).map(rule=>'\n委派限制：当前主代理 '+model+'，禁止创建或唤醒 '+rule.denyModels.join('、')+' 成员。不得改用通用委派工具绕过；如需升级模型，请交由用户切换主代理。').join('')+
        '\n按任务需要自主选择角色，用 spawn_role 创建有明确任务边界的后台成员；不要用通用 subagent 或 subagent_fork 代替角色分发。独立任务可并行，写文件范围避免重叠。成员没有你的历史，必须提供目标、材料、路径、授权和验收条件。小任务直接完成。使用原生 list_agents 查看成员，send_message({agent:成员名称,message:反馈}) 继续沟通，interrupt_agent 中断。结果由原生后台通知回到本会话；仍需要结果时用 wait_agent 等待，不忙轮询。';
    };
    add(agent.ctx.systemPrompt.context({name:'agent-roles:directory',order:130,required:true,interpolate:false,text:()=>directoryText()}));
    // Use the just-assembled model when a session switches routes before its next request.
    add(agent.ctx.on('system-prompt/assemble',async(_assembly,_context,next)=>{
      const assembly=await next();
      return {...assembly,contexts:assembly.contexts.map(c=>c.name==='agent-roles:directory'?{...c,text:directoryText(assembly.variables.model??currentModel(agent))}:c)};
    },{prepend:true}));
    add(agent.ctx.tools.register(defineTool({name:'spawn_role',description:'选择启用角色，通过 DSH 原生 Agent Team 启动独立后台成员。保留角色提示词、模型与工具策略；结果自动回到主会话，可用 send_message 继续沟通。',parameters:{role:{type:'string',required:true,description:'角色名称，来自角色目录。'},name:{type:'string',required:true,description:'本团队唯一成员名，小写字母数字及连字符；同角色可启动多个成员。'},prompt:{type:'string',required:true,description:'完整任务、输入材料、工作目录、可写范围与完成标准。'}},output,
      async execute(args,exec) {
        const role=store.catalog.roles.find(r=>r.name===args.role && r.enabled);
        if(!role) throw new Error('未找到启用角色：'+args.role);
        if(!exec.agent || ctx.subagents.rootOf(exec.agent)!==exec.agent) throw new Error('仅主代理可分发角色');
        assertFallbackHost(exec.agent,role);
        for(const candidate of roleModelChain(role))assertDelegation(exec.agent,candidate.model);
        const sessionId=randomUUID();
        let activation;
        try {
          activation=await ctx.subagents.startActivation({childId:sessionId,parent:exec.agent,name:args.name,label:role.description,prompt:[{type:'text',text:args.prompt}],provider:PREFIX+role.id,maxDepth:ctx.subagents.resolveMaxDepth(),delivery:'parent',signal:exec.signal});
          // Native delivery owns the outcome; observe infrastructure rejection.
          void activation.result.catch(()=>undefined);
        }
        catch(error) {
          const record=liveRecords.get(sessionId);
          if(record){record.status='failed';record.error??=String(error.message??error);observed(record);}
          throw error;
        }
        const record=liveRecords.get(activation.childId)??store.run(activation.childId);
        if(record){record.memberName=activation.name;await persist(record);}
        return {member:{id:activation.childId,name:activation.name,status:record?project(record).status:'inactive'},role:role.name,selection:record?.selection??null};
      }})));
    } catch(error) {
      const errors=release(disposers);
      installed.delete(agent);
      if(errors.length)throw new AggregateError([error,...errors],'角色挂载失败且清理出错',{cause:error});
      throw error;
    }
  }
  for(const agent of ctx.agents.list()) await install(agent);
  ctx.on('agent/created',({agent,source,signal})=>install(agent,source,signal));
  ctx.on('agent/disposed',({agent})=>{
    for(const dispose of (installed.get(agent)??[]).splice(0).reverse())dispose();installed.delete(agent);
    const record=liveRecords.get(agent.id);if(record)observed(record);
  });
  ctx.on('agent/status',({agent,status})=>{
    // A scoped idle listener may already have started a replacement driver.
    if(agent.status&&agent.status!==status)return;
    const record=liveRecords.get(agent.id);
    if(record){if(status==='running'){delete record.error;delete record.turnEndReason;}observed(record);}
  });
  for(const name of ['subagent/start','subagent/end'])ctx.on(name,event=>{
    const record=liveRecords.get(event.id)??store.run(event.id);
    if(record)observed(record);
  });
  ctx.on('session/event',(session,event)=>{
    if(event.type==='subagent/catalog') {
      const record=liveRecords.get(event.data.childId)??store.run(event.data.childId);
      if(record)observed(record);
      return;
    }
    const record=liveRecords.get(session.id); if(!record) return;
    if(event.type==='system/message') {
      const system=text(event.data.message.content);
      record.audit={...record.audit,systemHash:hash(system),rolePromptPresent:system.includes(record.role.prompt),adaptationPresent:system.includes('DSH 团队协作'),nativeSystemPresent:system.includes('You are an AI agent powered by DeepSeek Harness.'),skills:skillEvidence(record.skillSnapshot,system),systemSeq:event.seq,systemLength:system.length};
    } else if(event.type==='request/header') {
      const {config:selection,tools=[]}=event.data.header;
      record.audit={...record.audit,provider:selection.provider,model:selection.model,reasoningEffort:selection.reasoningEffort??'',fallbackIndex:record.fallbackIndex??0,fast:record.selection.fast===true,tools:tools.map(t=>t.name),requestSeq:event.seq};
    } else if(event.type==='assistant/message') {
      record.output=text(event.data.message.content).slice(0,30000); record.audit={...record.audit,responseReceived:true};
      if(record.retry&&!event.data.interrupted)record.retry={...record.retry,status:'succeeded',updatedAt:new Date().toISOString()};
    } else if(event.type==='turn/end') {
      endTurn(record,event.data.reason);
    } else return;
    record.updatedAt=new Date().toISOString(); observed(record);
  });
  for(const snapshot of store.runs.items) {
    const record=liveRecords.get(snapshot.sessionId)??snapshot;
    if(['running','provisioning'].includes(record.status)&&!ctx.agents.get(record.sessionId)){record.status='inactive';observed(record);}
  }
  async function dispatch(body) {
    if(body.action==='retryPersistence'){await store.flushRuns();return {persistenceError:store.persistenceError??null};}
    if(body.action==='list') return {apiVersion:2,catalog:store.catalog,tools:TOOLS,...delegationSettings(configContext,delegationRules()),...await store.presetPrompts(),persistenceError:store.persistenceError??null};
    if(body.action==='saveSettings') return saveDelegationSettings(configContext,body.revision,body.delegationRules);
    if(body.action==='models') return {...await modelDirectory(ctx.llm),fastProviders:fastProviders()};
    if(body.action==='skills') return {skills:await skillDirectory(ctx.skills,{cwd:ctx.workingDirectory.defaultDirectory})};
    if(body.action==='modelInfo') return ctx.llm.resolveModelInfo(body.provider,body.model);
    if(body.action==='run') {
      if(typeof body.sessionId!=='string'||!body.sessionId||body.sessionId.length>200)throw new Error('成员标识无效');
      const record=liveRecords.get(body.sessionId)??store.run(body.sessionId);
      if(!record)throw new Error('未找到成员记录');
      const {skillSnapshot,...run}=project(record);return {run};
    }
    if(body.action==='runs') {
      const items=store.runs.items.toReversed();
      const active=items.filter(r=>['running','provisioning'].includes(project(liveRecords.get(r.sessionId)??r).status));
      const activeIds=new Set(active.map(r=>r.sessionId));
      const visible=[...active,...items.filter(r=>!activeIds.has(r.sessionId))].slice(0,Math.max(200,active.length));
      const members=new Map();
      for(const record of visible)if(record.parentSessionId&&!members.has(record.parentSessionId)){
        try{members.set(record.parentSessionId,await ctx.subagents.listDescendants(record.parentSessionId));}
        catch(error){if(error.code!=='SESSION_QUERY_SESSION_NOT_FOUND')throw error;members.set(record.parentSessionId,[]);}
      }
      return {runs:visible.map(r=>{
        const member=members.get(r.parentSessionId)?.find(member=>member.id===r.sessionId);
        const run=project(liveRecords.get(r.sessionId)??r,member),{name,displayName,provider,model}=run.role;
        return {sessionId:run.sessionId,parentSessionId:run.parentSessionId,memberName:run.memberName,role:{name,displayName,provider,model},selection:run.selection,status:run.status,nativeStatus:run.nativeStatus,createdAt:run.createdAt,updatedAt:run.updatedAt,fallbackIndex:run.fallbackIndex,preview:(run.error||run.output||'').slice(0,300)};
      }),persistenceError:store.persistenceError??null};
    }
    if(body.action==='save') {
      const role=validateRole(body.role);
      for(const candidate of roleModelChain(role))validateFastProvider(candidate,fastProviders());
      if(role.enabled) await validateModelChain(ctx.llm,role,undefined,fastProviders());
      const known=role.skills.length?await skillDirectory(ctx.skills,{cwd:ctx.workingDirectory.defaultDirectory}):[];
      const previous=store.catalog.roles.find(r=>r.id===role.id);
      for(const name of role.skills) if(!known.some(s=>s.name===name) && !previous?.skills?.includes(name)) throw new Error('技能不可用：'+name);
      const catalog=await store.change(body.revision,roles=>{const i=roles.findIndex(r=>r.id===role.id);if(i<0)roles.push(role);else roles[i]=role;return roles;});
      registerProvider(role.id); return {catalog};
    }
    if(body.action==='delete') return {catalog:await store.change(body.revision,roles=>roles.filter(r=>r.id!==body.id))};
    throw new Error('未知操作');
  }
  ctx.effect(()=>ctx.webServer.register({kind:'prefix',path:'/agent-roles/api',handler:async(req,res,peer)=>{
    res.setHeader('Content-Type','application/json; charset=utf-8');res.setHeader('Cache-Control','no-store');
    const legacy=!peer&&typeof ctx.connection.requestRejection==='function';
    const admission=peer?{peer}:legacy?{rejection:ctx.connection.requestRejection(req)}:ctx.connection.admit(req);
    if(admission.rejection!==undefined || !legacy && admission.peer?.principal?.kind!=='owner'){res.statusCode=403;res.end(JSON.stringify({error:'请登录 DSH 后重试'}));return;}
    if(req.method!=='POST' || !String(req.headers['content-type']??'').startsWith('application/json')){res.statusCode=405;res.end(JSON.stringify({error:'只接受 JSON POST'}));return;}
    try {
      const chunks=[];let bytes=0; for await(const chunk of req){bytes+=chunk.length;if(bytes>1048576)throw new Error('请求超过 1 MiB');chunks.push(Buffer.from(chunk));}
      const body=JSON.parse(Buffer.concat(chunks).toString('utf8')); if(!body || typeof body.action!=='string')throw new Error('请求缺少 action');
      res.end(JSON.stringify(await dispatch(body)));
    }catch(e){res.statusCode=400;res.end(JSON.stringify({error:String(e.message??e)}));}
  }}),'agent-roles:api');
}

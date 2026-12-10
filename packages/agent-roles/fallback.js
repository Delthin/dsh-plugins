import { boundContextSummary, createUserMessage, LlmError } from '@deepseek-ai/dsh-llm';

const DELAYS=[1000,2000,4000];
const CANCEL_CODES=new Set(['ABORTED','CANCELLED','CANCELED']);
const QUOTA_CODES=new Set(['QUOTA','ACCOUNT_QUOTA']);
const IMMEDIATE_FALLBACK_CODES=new Set(['QUOTA','ACCOUNT_QUOTA','AUTH','MODEL']);
const HISTORY_LIMIT=64;
const RECOVERY_DELAY=5*60_000;
const MAX_RECOVERY_DELAY=60*60_000;
const summary=value=>String(value??'').slice(0,500);
const now=()=>new Date().toISOString();
export const nativeSelection=({provider,model,reasoningEffort})=>({provider,model,...reasoningEffort?{reasoningEffort}:{}});

function delay(ms,signal) {
  if(signal.aborted)return Promise.resolve(false);
  return new Promise(resolve=>{
    const timer=setTimeout(()=>{signal.removeEventListener('abort',abort);resolve(true);},ms);
    function abort(){clearTimeout(timer);resolve(false);}
    signal.addEventListener('abort',abort,{once:true});
  });
}

// The chain is a launch snapshot. Legacy records use ONLY their recorded active
// selection, even if the role catalog or the stored role now has fallbacks.
export function runModelChain(record) {
  const chain=record.modelChain??[record.selection];
  const index=record.modelChain?record.fallbackIndex??0:0;
  if(!Array.isArray(chain)||!chain.length||!Number.isSafeInteger(index)||index<0||index>=chain.length||chain.some(route=>!route||typeof route.provider!=='string'||!route.provider||typeof route.model!=='string'||!route.model))throw new Error('角色模型链启动快照无效');
  if(record.modelChain && JSON.stringify(nativeSelection(chain[index]))!==JSON.stringify(nativeSelection(record.selection)))throw new Error('角色活动模型与模型链快照不一致');
  return {chain:structuredClone(chain),index};
}

/**
 * Own request-error before the Host llm-retry listener, including its `always`
 * mode. Never delegate this bounded policy to native provider retry policies.
 * Same-route retries stay in the prepared step; route switches must open a new
 * turn so the Host rebuilds capabilities, tools and prompt for the new route.
 */
export function installRoleFallback(agent,record,{persist,observe,assertCandidate=()=>{},notify=()=>{},wait=delay,clock=Date.now}={}) {
  const snapshot=runModelChain(record);
  const chain=snapshot.chain;
  // No configured alternatives: retain the Host's existing retry behavior.
  if(chain.length===1)return ()=>{};
  let index=snapshot.index,pending,disposed=false;
  const lifetime=new AbortController(),disposers=[];
  // Ordered chains require the public rc.1 model/inbox continuation API.
  if(typeof agent.model?.select!=='function'||typeof agent.inbox?.append!=='function'||typeof agent.inbox?.remove!=='function'||typeof agent.followup!=='function')throw new Error('角色模型回退需要 DSH >=0.2.2-rc.3 的模型选择与原生 inbox API');
  const save=()=>persist(record);
  const changed=()=>observe(record);
  function recoveryAfter(failure,time=clock()) {
    const backoffStep=Math.min((record.recovery?.backoffStep??0)+1,5);
    if(QUOTA_CODES.has(failure.code))return {status:'disabled',backoffStep,code:failure.code};
    const delayMs=Math.min(RECOVERY_DELAY*2**(backoffStep-1),MAX_RECOVERY_DELAY);
    return {backoffStep,delayMs,retryAt:new Date(time+delayMs).toISOString()};
  }
  const history=(from,to,reason,code)=>{
    record.fallbackHistory=[...(record.fallbackHistory??[]),{from:structuredClone(from),to:structuredClone(to),reason,code,time:new Date(clock()).toISOString()}].slice(-HISTORY_LIMIT);
  };
  function announce(kind,from,to,code,reason) {
    const notice={kind,from:structuredClone(from),to:structuredClone(to),code,reason,time:new Date(clock()).toISOString()};
    try {record.modelNotice={...notice,status:'delivered',messageId:notify(notice)};}
    catch(error){record.modelNotice={...notice,status:'failed',error:summary(error.message??error)};}
    changed();
  }
  if(record.recovery?.status==='probing'&&(index!==0||!Number.isSafeInteger(record.recovery.returnIndex)||record.recovery.returnIndex<1||record.recovery.returnIndex>=chain.length))throw new Error('角色模型恢复快照无效');
  if(record.recovery?.status==='probing'&&!record.recovery.backoffStep) {record.recovery.backoffStep=1;changed();}
  if(index>0&&!record.recovery?.backoffStep) {
    const failure=record.fallbackHistory?.findLast(entry=>entry.from?.provider===chain[0].provider&&entry.from?.model===chain[0].model);
    const last=Date.parse(failure?.time);
    record.recovery=recoveryAfter(failure??{},Number.isFinite(last)?last:clock());
    changed();
  }
  function probePrimary() {
    const deadline=Date.parse(record.recovery?.retryAt);
    if(disposed||pending||lifetime.signal.aborted||index===0||record.recovery?.status==='disabled'||!Number.isFinite(deadline)||clock()<deadline)return;
    const returnIndex=index;
    try {
      assertCandidate(chain[0]);
      agent.model.select(nativeSelection(chain[0]));
    } catch(error) {
      record.recovery={...recoveryAfter({}),error:summary(error.message??error)};changed();return;
    }
    index=0;record.fallbackIndex=0;record.selection=structuredClone(chain[0]);
    record.recovery={...record.recovery,status:'probing',returnIndex};
    changed();
  }
  // Inbox claims precede route capture. Stream settlement is after the request
  // commits and before tools/next-step preparation; never switch a frozen call.
  disposers.push(agent.ctx.on('agent/inbox/claimed',probePrimary,{prepend:true}));
  disposers.push(agent.ctx.on('agent/assistant-stream',({frame})=>{
    if(disposed||frame.type!=='end'||frame.outcome.kind!=='committed'||frame.outcome.eventType!=='assistant/message')return;
    const event=agent.session.snapshotEvents(frame.outcome.seq,frame.outcome.seq+1)[0];
    if(!event||event.data.interrupted)return;
    if(record.recovery?.status==='probing') {
      const from=chain[record.recovery.returnIndex];
      delete record.recovery;
      history(from,chain[0],'首选模型恢复调用成功','RECOVERED');
      announce('recovered',from,chain[0],'RECOVERED','首选模型恢复调用成功');
    } else probePrimary();
  },{prepend:true}));
  function removePending() {
    if(!pending)return;
    const item=pending;pending=undefined;
    item.signal.removeEventListener('abort',item.abort);
    agent.inbox.remove(item.message.id);
  }
  function cancelPending() {
    if(!pending)return;
    const item=pending;pending=undefined;
    item.signal.removeEventListener('abort',item.abort);
    record.retry={...record.retry,status:'cancelled',updatedAt:now()};
    changed();
    // Cancellation can be delivered by a session/event observer while Session
    // is still publishing turn/end. Inbox removal appends another event, so
    // defer that write until publication exits; suppress waking immediately.
    queueMicrotask(()=>{
      try {agent.inbox.remove(item.message.id);}
      catch(error){record.status='failed';record.error='无法移除已取消的角色续接：'+summary(error.message??error);changed();}
    });
  }
  function failContinuation(error) {
    removePending();
    record.status='failed';record.error=summary(error.message??error);
    record.retry={...record.retry,status:'failed',updatedAt:now()};
    changed();
  }
  disposers.push(agent.ctx.on('agent/status',({status})=>{
    if(status!=='idle'||!pending)return;
    const item=pending;
    if(disposed||item.signal.aborted||lifetime.signal.aborted){cancelPending();return;}
    // A failed native turn exits kick() before draining pending input. Keep the
    // continuation queued through turn/end (also preventing child settlement),
    // then re-submit that exact message synchronously at the true idle boundary.
    // whenIdle() follows the replacement driver; no duplicate prompt is inserted.
    const queued=agent.inbox.nextTurn.some(message=>message.id===item.message.id);
    if(!queued){cancelPending();return;}
    try {
      removePending();
      record.retry={...record.retry,status:'continued',updatedAt:now()};
      delete record.error;
      agent.followup(item.message);
      changed();
    } catch(error){failContinuation(error);}
  },{prepend:true}));
  disposers.push(agent.ctx.on('agent/request-error',async({turn,step,provider,failure,signal})=>{
    if(disposed||signal.aborted||lifetime.signal.aborted||CANCEL_CODES.has(failure.code))return;
    const fused=AbortSignal.any([signal,lifetime.signal]);
    const previous=record.retry;
    const retries=previous?.turn===turn&&previous.step===step&&previous.index===index?previous.retries:0;
    const reason=summary(failure.message),code=failure.code;
    // Provider mismatch means another owner changed this role's route. Fail
    // closed rather than applying an old snapshot to an unrelated request.
    if(provider!==chain[index].provider)throw new Error('角色请求供应商与活动模型链不一致');
    const probing=record.recovery?.status==='probing';
    if(!probing&&!IMMEDIATE_FALLBACK_CODES.has(code)&&retries<DELAYS.length) {
      const delayMs=DELAYS[retries];
      record.retry={turn,step,index,retries:retries+1,maxRetries:DELAYS.length,delayMs,code,reason,status:'waiting',updatedAt:now()};
      await save();
      if(fused.aborted||!await wait(delayMs,fused)||fused.aborted) {
        record.retry={...record.retry,status:'cancelled',updatedAt:now()};changed();return;
      }
      record.retry={...record.retry,status:'retrying',updatedAt:now()};
      await save();
      if(fused.aborted)return;
      return {kind:'retry'};
    }
    if(index+1>=chain.length) {
      const message='角色模型链已耗尽（'+chain.length+' 个模型）：'+chain[index].provider+'/'+chain[index].model+' ['+code+'] '+reason;
      record.status='failed';record.error=message;
      record.retry={turn,step,index,retries,maxRetries:DELAYS.length,delayMs:0,code,reason,status:'exhausted',updatedAt:now()};
      await save();
      if(fused.aborted)return;
      announce('exhausted',chain[index],chain[index],code,reason);
      throw new LlmError(message,code);
    }
    const recovery=index===0?recoveryAfter(failure):record.recovery;
    const nextIndex=probing?record.recovery.returnIndex:index+1,selection=structuredClone(chain[nextIndex]);
    assertCandidate(selection);
    if(fused.aborted)return;
    // Public select records the complete NEXT-step route. Returning retry here
    // would still call the old frozen route, so deliberately end this turn.
    agent.model.select(nativeSelection(selection));
    const time=now();
    const from=chain[index];
    history(from,selection,reason,code);
    index=nextIndex;record.fallbackIndex=index;record.selection=selection;
    record.recovery=recovery;
    record.retry={turn,step,index:nextIndex,retries:0,maxRetries:DELAYS.length,delayMs:0,code,reason,status:'switching',updatedAt:time};
    await save();
    if(fused.aborted){record.retry={...record.retry,status:'cancelled',updatedAt:now()};changed();return;}
    announce('fallback',from,selection,code,reason);
    const message=createUserMessage({source:{kind:'agent-role-fallback',form:'notice',summary:boundContextSummary('角色模型回退：'+selection.provider+'/'+selection.model)},content:[{type:'text',text:'模型请求失败后已切换到 '+selection.provider+'/'+selection.model+'。请在本成员的同一会话中继续原任务，沿用已有历史和已提交的工具结果；从失败的模型请求继续，避免重复执行已经完成的工具操作。'}]});
    const abort=()=>cancelPending();
    pending={message,signal:fused,abort};
    fused.addEventListener('abort',abort,{once:true});
    try {agent.inbox.append('next-turn',message);} catch(error){removePending();throw error;}
    if(fused.aborted)cancelPending();
    // Do not call next(): native llm-retry must not add calls or delays.
    return;
  },{prepend:true}));
  return ()=>{
    if(disposed)return;
    disposed=true;
    lifetime.abort();
    removePending();
    for(const dispose of disposers.reverse())dispose();
  };
}

export function isFallbackContinuing(record) {
  return record.retry?.status==='switching';
}

// agent/error is intentionally not a recovery hook: a thrown LlmError there
// can originate from tool execution, prompt plugins or persistence, and the
// public event carries no preparation/transport provenance to distinguish it.
// Adapter stream failures normalized into request-error use the policy above.

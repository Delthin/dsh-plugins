import { nativeSelection } from './fallback.js';

export async function installRoleRuntime(agent,selection,allowed) {
  const scoped=agent.ctx,disposers=[];
  try {
    if(typeof scoped.tools.setExecutor==='function') {
      const {NativeToolExecutor}=await import('@deepseek-ai/dsh-tool-executor-native');
      const native=new NativeToolExecutor(scoped);
      disposers.push(scoped.tools.setExecutor({
        describe:definitions=>native.describe(definitions.filter(tool=>allowed.has(tool.name))),
        execute:input=>native.execute(input),
      }));
    } else {
      const {AgentToolRegistry}=await import('@deepseek-ai/dsh-tools/pipeline');
      const registry=new AgentToolRegistry();
      disposers.push(scoped.tools.setRoot(registry));
      registry.set(agent,registry.getAll().filter(tool=>allowed.has(tool.name)).map(tool=>tool.name));
    }
    agent.model.select(nativeSelection(selection));
    return disposers;
  } catch(error) {
    for(const dispose of disposers.reverse())dispose();
    throw error;
  }
}

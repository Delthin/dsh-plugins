import { symbols } from '@deepseek-ai/cordis';
import { ToolRuntime } from '@deepseek-ai/dsh-tools';
import { scopeOf, scopeChainOf } from '@deepseek-ai/dsh-scope';

const originalOf = value => value?.[symbols.original] ?? value;
const roots = new WeakMap();
const listeners = new WeakMap();
let installation;
const isPtc = root => typeof root?.bindings === 'function' && typeof root?.declaredBy === 'function';

// Observe native root ownership; never replace its execution or scope resolution.
export function installRegistryRoots() {
  if (typeof ToolRuntime.prototype.setRoot !== 'function') return () => {};
  if (!installation) {
    const descriptor = Object.getOwnPropertyDescriptor(ToolRuntime.prototype, 'setRoot');
    const wrapper = function (root) {
      const result = descriptor.value.call(this, root);
      const runtime = originalOf(this), scope = scopeOf(this.ctx);
      this.ctx.effect(() => {
        let records = roots.get(runtime);
        if (!records) roots.set(runtime, records = new Set());
        const record = { root, scope };
        records.add(record);
        const undo = [...(listeners.get(runtime) ?? [])].map(listener => listener(root));
        return () => { records.delete(record); undo.forEach(dispose => dispose?.()); };
      }, 'tool-wrap:registry-root');
      return result;
    };
    Object.defineProperty(ToolRuntime.prototype, 'setRoot', { ...descriptor, value: wrapper });
    installation = { descriptor, wrapper, references: 0 };
  }
  const current = installation;
  current.references++;
  return () => {
    if (--current.references) return;
    if (ToolRuntime.prototype.setRoot === current.wrapper) Object.defineProperty(ToolRuntime.prototype, 'setRoot', current.descriptor);
    installation = undefined;
  };
}
export function ptcRoot(tools, scope, toolStep) {
  const records = roots.get(originalOf(tools));
  if (toolStep) return [...(records ?? [])].find(record => isPtc(record.root) && record.root.declaredBy(toolStep))?.root;
  for (const key of [...scopeChainOf(scope), undefined]) {
    const record = [...(records ?? [])].find(record => record.scope === key);
    if (record) return isPtc(record.root) ? record.root : undefined;
  }
}
export function registerPtcBindings(tools, definitions, enabled = () => true) {
  const runtime = originalOf(tools), active = new Map();
  const attach = root => {
    if (!isPtc(root) || active.has(root)) return;
    const remove = root.include({
      get: name => enabled() ? definitions.find(definition => definition.name === name) : undefined,
      getAll: () => enabled() ? definitions : [],
    });
    const dispose = () => { if (active.delete(root)) remove(); };
    active.set(root, dispose);
    return dispose;
  };
  let callbacks = listeners.get(runtime);
  if (!callbacks) listeners.set(runtime, callbacks = new Set());
  callbacks.add(attach);
  for (const { root } of roots.get(runtime) ?? []) attach(root);
  return () => { callbacks.delete(attach); for (const dispose of [...active.values()]) dispose(); };
}

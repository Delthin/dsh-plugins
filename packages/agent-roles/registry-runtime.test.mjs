import test from 'node:test';
import assert from 'node:assert/strict';
import { Context } from '@deepseek-ai/cordis';
import { ToolRuntime, defineTool } from '@deepseek-ai/dsh-tools';
import { SystemPrompt } from '@deepseek-ai/dsh-system-prompt';
import { createScope } from '@deepseek-ai/dsh-scope';
import { installRoleRuntime } from './runtime.js';

test('registry roles expose only their allowed tools and clean up failed model selection', async t => {
  if (typeof ToolRuntime.prototype.setRoot !== 'function') return t.skip('Requires the alpha.4 registry host');
  const ctx = new Context();
  try {
    new SystemPrompt(ctx, { includeHarnessIdentity: false });
    new ToolRuntime(ctx);
    for (const name of ['read', 'write']) ctx.tools.register(defineTool({
      name, description: name, parameters: {},
      output: { schema: { type: 'string' }, render: (_args, value) => [{ type: 'text', text: value }] },
      execute: async () => name,
    }));
    for (const names of [['read'], []]) {
      let selected;
      const agent = { model: { select: value => { selected = value; } } };
      agent.ctx = createScope(ctx, agent).ctx;
      const disposers = await installRoleRuntime(agent, { provider: 'fixture', model: 'fixture', fast: false }, new Set(names));
      assert.deepEqual(selected, { provider: 'fixture', model: 'fixture' });
      assert.deepEqual(ctx.tools.getAll(agent).map(tool => tool.name), names);
      assert.equal(ctx.tools.get('write', agent), undefined);
      disposers.reverse().forEach(dispose => dispose());
    }
    const failed = { model: { select() { throw new Error('selection failed'); } } };
    failed.ctx = createScope(ctx, failed).ctx;
    await assert.rejects(installRoleRuntime(failed, { provider: 'fixture', model: 'fixture' }, new Set(['read'])), /selection failed/);
    assert.throws(() => ctx.tools.getAll(failed), /root|registry/i);
  } finally { await ctx.fiber.dispose(); }
});

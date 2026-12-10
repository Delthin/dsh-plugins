import { createRequire } from "node:module";
import { realpathSync } from "node:fs";
const runtime = createRequire(realpathSync(process.argv[1]));
const { LlmAdapter, LlmError, attributionHeaders, resolveRetryPolicy } = await import(runtime.resolve("@deepseek-ai/dsh-llm"));

export const name = "playground-native-model";
export const inject = ["llm"];
export function apply(ctx, config) {
  class NativeRelay extends LlmAdapter {
    providerInfo() { return { id: config.provider, name: config.provider }; }
    async listModels() { return [config.modelInfo]; }
    async resolveModel(provider, model) {
      if (provider !== config.provider || model !== config.modelInfo.id) throw new LlmError("Model is outside the confirmed trial", "NO_MODEL");
      return config.modelInfo;
    }
    providerRetryPolicy() { return resolveRetryPolicy({ mode: "normal", maxRetries: 0 }, "playground"); }
    async *stream(options) {
      const fields = ["provider", "model", "messages", "system", "tools", "toolHistory", "reasoningEffort", "temperature", "maxTokens", "stop", "purpose"];
      const body = Object.fromEntries(fields.filter(field => options[field] !== undefined).map(field => [field, options[field]]));
      const response = await fetch(config.url, {
        method: "POST", signal: options.signal,
        headers: { ...attributionHeaders(), "content-type": "application/json", authorization: "Bearer " + process.env.DSH_PLAYGROUND_RELAY_TOKEN },
        body: JSON.stringify(body),
      });
      if (!response.ok) throw new LlmError("Native model relay returned HTTP " + response.status + ": " + (await response.text()).slice(0, 4000), "MODEL_RELAY");
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let pending = "", finished = false;
      try {
        while (true) {
          const { done, value } = await reader.read();
          pending += decoder.decode(value, { stream: !done });
          const lines = pending.split(String.fromCharCode(10)); pending = lines.pop();
          for (const line of lines) {
            if (!line) continue;
            const chunk = JSON.parse(line);
            if (chunk.error) throw new LlmError(chunk.error.message, chunk.error.code);
            if (chunk.type === "finish") finished = true;
            yield chunk;
          }
          if (done) break;
        }
        if (pending.trim() || !finished) throw new LlmError("Native model relay ended before its finish event", "MODEL_RELAY");
      } finally { await reader.cancel().catch(() => {}); reader.releaseLock(); }
    }
  }
  ctx.effect(() => ctx.llm.registerAdapter([config.provider], new NativeRelay()));
}
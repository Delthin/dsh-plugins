import http from "node:http";
import { randomBytes, timingSafeEqual } from "node:crypto";
import { once } from "node:events";

const blocks = new Set(["text", "reasoning", "tool-call", "tool-addition", "tool-removal"]);
const fields = ["messages", "system", "tools", "toolHistory", "reasoningEffort", "temperature", "maxTokens", "stop", "purpose"];

function requestOf(value, settings, runId) {
  if (!value || value.provider !== settings.hostProvider || value.model !== settings.model || !Array.isArray(value.messages)) throw new Error("Relay request must use the confirmed model");
  for (const message of value.messages) {
    if (!message || !["system", "developer", "user", "assistant", "tool"].includes(message.role) || !Array.isArray(message.content)) throw new Error("Invalid native message");
    if (message.content.some(block => !block || !blocks.has(block.type))) throw new Error("Host relay supports text and tool messages, not host attachments");
  }
  const options = Object.fromEntries(fields.filter(field => value[field] !== undefined).map(field => [field, value[field]]));
  if (options.maxTokens !== undefined && (!Number.isInteger(options.maxTokens) || options.maxTokens < 1)) throw new Error("Invalid output limit");
  return { ...options, provider: settings.hostProvider, model: settings.model, sessionId: "playground-" + runId, maxTokens: Math.min(options.maxTokens ?? settings.maxTokens, settings.maxTokens) };
}

export async function startModelRelay(llm, settings, runId) {
  const token = randomBytes(32).toString("hex");
  const expected = Buffer.from("Bearer " + token);
  const controllers = new Set();
  let busy = false;
  let closing;
  const server = http.createServer(async (req, res) => {
    const supplied = Buffer.from(req.headers.authorization || "");
    if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) { res.writeHead(401).end(); return; }
    if (req.method !== "POST" || req.url !== "/stream") { res.writeHead(404).end(); return; }
    if (busy) { res.writeHead(409).end("A model request is already active"); return; }
    busy = true;
    const controller = new AbortController();
    controllers.add(controller);
    res.on("close", () => { if (!res.writableFinished) controller.abort(); });
    try {
      let size = 0; const parts = [];
      for await (const part of req) {
        size += part.length;
        if (size > 16 * 1024 * 1024) throw new Error("Native model request exceeds 16 MiB");
        parts.push(part);
      }
      const options = requestOf(JSON.parse(Buffer.concat(parts).toString("utf8")), settings, runId);
      options.signal = AbortSignal.any([controller.signal, AbortSignal.timeout(settings.timeout * 1000)]);
      res.writeHead(200, { "content-type": "application/x-ndjson", "cache-control": "no-store" });
      for await (const chunk of llm.stream(options)) {
        if (res.destroyed) break;
        if (!res.write(JSON.stringify(chunk) + String.fromCharCode(10))) await once(res, "drain", { signal: options.signal });
      }
      res.end();
    } catch (error) {
      if (!res.destroyed) {
        if (!res.headersSent) res.writeHead(400, { "content-type": "application/json" });
        res.end(JSON.stringify({ error: { code: error.code || "MODEL_RELAY", message: String(error.message).split(token).join("[REDACTED]") } }) + String.fromCharCode(10));
      }
    } finally { controllers.delete(controller); busy = false; }
  });
  server.requestTimeout = 30000;
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  return {
    token,
    url: "http://host.docker.internal:" + server.address().port + "/stream",
    close() {
      if (!closing) {
        closing = new Promise(resolve => server.close(resolve));
        for (const controller of controllers) controller.abort();
        server.closeAllConnections();
      }
      return closing;
    },
  };
}
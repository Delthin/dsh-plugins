import { constants, promises as fs } from 'node:fs';
import { spawn, execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { startModelRelay } from './model-relay.js';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomUUID } from 'node:crypto';

const exec = promisify(execFile);
export const PACKAGE = '@delthin/dsh-playground';
export const API = '/api/playground-88e8a75e';
const packageDir = path.dirname(fileURLToPath(import.meta.url));
const authorCalibration = { baseline: 0, oracle: 1, agentTrials: 0, source: '作者侧独立 Docker 校准；Harbor 官方 CLI trial 尚未执行。模型通过率未知。' };
export const SEEDS = [
  { id: 'published-guide-update', title: '修复文档发布流水线', calibration: authorCalibration },
  { id: 'scoped-procurement-update', title: '修复采购方案导出器的数据污染', calibration: authorCalibration },
  { id: 'csv-order-cleaning', title: 'CSV 订单清洗与汇总', calibration: null },
  { id: 'sqlite-monthly-revenue', title: 'SQLite 月度净收入查询', calibration: null },
];
const forbiddenFile = /(^|\/)(\.env(?:\..*)?|\.credentials[^/]*|id_rsa|id_ed25519|[^/]*\.(?:pem|key))$/i;
const secretPattern = /-----BEGIN [A-Z ]*PRIVATE KEY-----|\b(?:sk-[A-Za-z0-9_-]{20,})\b/;
const evidenceTextLimit = 2 * 1024 * 1024;
const collectionScrubLimit = 8 * 1024 * 1024;
const trialResultLimit = 16 * 1024 * 1024;
const traceStepLimit = 400;
const consoleLogLimit = 200000;
const isTrialResult = file => /^job\/[^/]+\/result\.json$/.test(file);
const isTrialTrace = file => /^job\/[^/]+\/agent\/dsh\.jsonl$/.test(file);
const isActiveRun = run => ['starting', 'running', 'stopping'].includes(run.status);
const completeLines = text => text.slice(0, text.lastIndexOf('\n') + 1);
const readFlags = constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK;
const directoryFlags = readFlags | constants.O_DIRECTORY;
const text = (value, name, max = 240) => {
  if (typeof value !== 'string' || !value.trim() || value.length > max || value.includes('\0')) throw new Error(`${name} 无效`);
  return value.trim();
};
const number = (value, name, min, max) => {
  if (!Number.isFinite(value) || value < min || value > max) throw new Error(`${name} 必须在 ${min}–${max} 之间`);
  return value;
};
export function cleanRelative(value) {
  if (typeof value !== 'string' || !value || path.isAbsolute(value) || value.includes('\\') || value.split('/').some(x => !x || x === '..' || x === '.') || value.includes('\0')) throw new Error('文件路径必须位于当前任务或运行目录内');
  return value;
}
export function ruleOf(value) {
  const key = text(value?.key, '奖励字段', 80);
  if (!/^[A-Za-z][A-Za-z0-9_.-]*$/.test(key)) throw new Error('奖励字段格式无效');
  return { key, threshold: number(value.threshold, '通过阈值', -1000000, 1000000) };
}
export function classify(result, rule) {
  if (result.exception_info) {
    const type = result.exception_info.exception_type || 'ExecutionError';
    const status = /Timeout/.test(type) ? 'timed_out' : /Cancel/.test(type) ? 'cancelled' : 'error';
    return { status, executionStatus: status, reward: null, errorKind: type, error: result.exception_info.exception_message || type };
  }
  const reward = result.verifier_result?.rewards?.[rule.key];
  if (typeof reward !== 'number' || !Number.isFinite(reward)) return { status: 'error', reward: null, error: `验证器未返回数值奖励 ${rule.key}` };
  if (!result.finished_at) return { status: 'error', reward: null, error: 'Harbor trial 尚未完成' };
  return { status: reward >= rule.threshold ? 'passed' : 'failed', executionStatus: 'completed', reward, errorKind: null, error: null };
}
const stripControls = value => String(value).replace(/\u001b\[[0-?]*[ -/]*[@-~]/g, '');
const redactLiteral = (value, secret) => secret ? value.split(secret).join('[REDACTED]') : value;
export function redact(value, secret) {
  const out = redactLiteral(stripControls(value), secret);
  return out.replace(/\bsk-[A-Za-z0-9_-]{20,}\b/g, '[REDACTED]');
}
const isRecord = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const finiteOrNull = value => Number.isFinite(value) ? value : null;
const redactedString = (value, secret, limit) => typeof value === 'string' ? redact(value, secret).slice(0, limit) : null;

function unsafeStoragePath() {
  return Object.assign(new Error('存储路径包含符号链接或不支持的文件类型'), { code: 'UNSAFE_STORAGE_PATH' });
}

async function optionalStorage(operation) {
  try { return await operation(); }
  catch (error) {
    if (['ENOENT', 'ENOTDIR', 'ELOOP', 'UNSAFE_STORAGE_PATH'].includes(error.code)) return null;
    throw error;
  }
}

async function verifiedPath(root, relative, directory = false) {
  const parts = relative ? cleanRelative(relative).split('/') : [];
  let full = root;
  let stat;
  for (let i = 0; i <= parts.length; i++) {
    stat = await fs.lstat(full);
    if (i < parts.length || directory) {
      if (!stat.isDirectory()) throw unsafeStoragePath();
    } else if (!stat.isFile()) throw unsafeStoragePath();
    if (i < parts.length) full = path.join(full, parts[i]);
  }
  if (await fs.realpath(full) !== full || (full !== root && await fs.realpath(path.dirname(full)) !== path.dirname(full))) throw unsafeStoragePath();
  return { full, stat };
}

const sameFile = (first, second) => first.dev === second.dev && first.ino === second.ino;

async function withStorageFile(root, relative, use) {
  const before = await verifiedPath(root, relative);
  const handle = await fs.open(before.full, readFlags);
  try {
    const stat = await handle.stat();
    const after = await verifiedPath(root, relative);
    if (!stat.isFile() || !sameFile(stat, before.stat) || !sameFile(stat, after.stat)) throw unsafeStoragePath();
    return await use(handle, stat, before.full);
  } finally { await handle.close(); }
}

async function readStorageFile(root, relative, limit, allowPartial = false) {
  return withStorageFile(root, relative, async (handle, stat) => {
    const truncatedByBytes = stat.size > limit;
    let data = null;
    if (!truncatedByBytes || allowPartial) {
      const buffer = Buffer.alloc(Math.min(stat.size, limit));
      let length = 0;
      while (length < buffer.length) {
        const { bytesRead } = await handle.read(buffer, length, buffer.length - length, length);
        if (!bytesRead) break;
        length += bytesRead;
      }
      data = buffer.subarray(0, length);
    }
    return { data, bytes: stat.size, mode: stat.mode, truncatedByBytes };
  });
}

async function readEventLines(root, relative, visit) {
  return withStorageFile(root, relative, async (handle, stat) => {
    if (!stat.size) return true;
    const stream = handle.createReadStream({ end: stat.size - 1, autoClose: false, encoding: 'utf8' });
    let pending = '';
    for await (const chunk of stream) {
      const lines = chunk.split('\n');
      for (let i = 0; i < lines.length; i++) {
        if (pending !== null) {
          pending = pending.length + lines[i].length <= evidenceTextLimit ? pending + lines[i] : null;
        }
        if (i < lines.length - 1) {
          if (pending !== null) visit(pending);
          pending = '';
        }
      }
    }
    if (pending !== null) visit(pending);
    return true;
  });
}

async function projectionText(root, relative, limit = evidenceTextLimit, allowPartial = false) {
  try {
    const { data, truncatedByBytes } = await readStorageFile(root, relative, limit, allowPartial);
    return data && !data.includes(0) ? { text: data.toString('utf8'), truncatedByBytes } : null;
  } catch { return null; }
}

function redactJSON(value, secret) {
  if (typeof value === 'string') return redact(value, secret);
  if (value === null || typeof value !== 'object') return value;
  const result = Array.isArray(value) ? [] : {};
  const pending = [[value, result]];
  while (pending.length) {
    const [source, target] = pending.pop();
    for (const [key, item] of Object.entries(source)) {
      let sanitized = item;
      if (typeof item === 'string') sanitized = redact(item, secret);
      else if (item !== null && typeof item === 'object') {
        sanitized = Array.isArray(item) ? [] : {};
        pending.push([item, sanitized]);
      }
      if (Array.isArray(target)) target[key] = sanitized;
      else Object.defineProperty(target, redact(key, secret), { value: sanitized, enumerable: true, configurable: true, writable: true });
    }
  }
  return result;
}

function redactEvidenceText(value, file, secret) {
  const jsonLine = line => {
    try { JSON.parse(line); } catch { return redact(line, secret); }
    // Rewrite only string tokens, so deep structures and numeric literals never need to be serialized.
    const parts = [];
    let offset = 0;
    for (let start = line.indexOf('"'); start !== -1;) {
      let end = start + 1;
      for (; line[end] !== '"'; end++) {
        if (line[end] === '\\') end++;
      }
      end++;
      const original = JSON.parse(line.slice(start, end));
      const sanitized = redact(original, secret);
      if (sanitized !== original) {
        parts.push(line.slice(offset, start), JSON.stringify(sanitized));
        offset = end;
      }
      start = line.indexOf('"', end);
    }
    return parts.length ? parts.join('') + line.slice(offset) : line;
  };
  if (file.endsWith('.json')) return jsonLine(value);
  if (file.endsWith('.jsonl')) return value.split(/(\r?\n)/).map((line, index) => index % 2 ? line : jsonLine(line)).join('');
  return redact(value, secret);
}

async function projectResult(root, directory, file, secret) {
  const data = await projectionText(root, `${directory}/${file}`, trialResultLimit);
  if (!data) return null;
  let result;
  try { result = JSON.parse(data.text); } catch { return null; }
  if (!isRecord(result)) return null;
  const rewards = result.verifier_result?.rewards;
  const metadata = result.agent_result?.metadata;
  const exception = result.exception_info;
  return {
    file: redact(file, secret),
    rewards: redactJSON(Object.fromEntries(Object.entries(isRecord(rewards) ? rewards : {}).filter(([, value]) => Number.isFinite(value))), secret),
    agentMetadata: redactJSON(Object.fromEntries(Object.entries(isRecord(metadata) ? metadata : {}).filter(([, value]) =>
      value === null || ['string', 'boolean'].includes(typeof value) || Number.isFinite(value))), secret),
    exception: exception == null ? null : {
      type: redactedString(exception.exception_type, secret, 2000),
      message: redactedString(exception.exception_message, secret, 2000),
    },
    startedAt: redactedString(result.started_at, secret),
    finishedAt: redactedString(result.finished_at, secret),
  };
}

function sanitizeTrace(value, secret, depth = 0) {
  if (typeof value === 'string') return redactedString(value, secret, 4000);
  if (typeof value === 'number') return finiteOrNull(value);
  if (value === null || typeof value === 'boolean') return value;
  if (depth >= 6) return null;
  if (Array.isArray(value)) return value.slice(0, 50).map(item => sanitizeTrace(item, secret, depth + 1));
  return Object.fromEntries(Object.keys(value).slice(0, 50).map(key =>
    [redactedString(key, secret, 4000), sanitizeTrace(value[key], secret, depth + 1)]));
}

function traceStep(source, index, line, secret, toolNames) {
  let raw;
  try { raw = JSON.parse(source); } catch {
    const sanitized = redact(source, secret);
    return { index, line, type: 'unparsed', phase: null, timestamp: null, title: 'unparsed', summary: sanitized.slice(0, 320), toolName: null, usage: null, raw: sanitized.slice(0, 2000) };
  }
  const event = isRecord(raw) ? raw : {};
  const firstLabel = (...values) => values.find(value => typeof value === 'string' && value.length);
  const type = redactedString(firstLabel(event.type), secret) || 'event';
  const phase = redactedString(event.phase, secret);
  const timestamp = redactedString(firstLabel(event.timestamp, event.ts, event.time, event.createdAt), secret);
  const toolName = redactedString(firstLabel(event.toolName, event.tool, event.name, event.call?.name, toolNames.get(event.callId)), secret);
  if (event.type === 'tool_call' && typeof event.callId === 'string' && toolName) toolNames.set(event.callId, toolName);
  const title = [type, phase, toolName || redactedString(event.reason?.kind, secret)].filter(Boolean).join(' · ').slice(0, 240);
  const summary = [event.message, event.text, event.content, event.summary, event.result, event.error, event.reason?.message, event.delta]
    .find(value => typeof value === 'string') ?? (event.type === 'tool_call' && event.input != null ? JSON.stringify(sanitizeTrace(event.input, secret)) : undefined);
  const usage = event.usage;
  return {
    index, line, type, phase, timestamp, title, summary: redactedString(summary, secret, 320), toolName,
    usage: usage && typeof usage === 'object' ? {
      inputTokens: Number.isInteger(usage.totalTokens) && Number.isInteger(usage.outputTokens) && usage.totalTokens >= usage.outputTokens ? usage.totalTokens - usage.outputTokens : null,
      outputTokens: finiteOrNull(usage.outputTokens),
      cacheTokens: finiteOrNull(usage.cacheReadTokens ?? usage.cacheTokens ?? (usage.totalTokens === usage.inputTokens + usage.outputTokens ? 0 : null)),
    } : null,
    raw: sanitizeTrace(raw, secret),
  };
}

async function projectTrace(root, directory, file, secret, live) {
  const data = await projectionText(root, `${directory}/${file}`, evidenceTextLimit, true);
  if (!data) return null;
  const { truncatedByBytes } = data;
  const text = truncatedByBytes || live ? completeLines(data.text) : data.text;
  const lines = text.split(/\r?\n/);
  const steps = [];
  const toolNames = new Map();
  let totalLines = 0;
  for (const [index, source] of lines.entries()) {
    if (!source.trim()) continue;
    if (totalLines < traceStepLimit) steps.push(traceStep(source, totalLines, index + 1, secret, toolNames));
    totalLines++;
  }
  const truncatedByLines = totalLines > traceStepLimit;
  return { file: redact(file, secret), totalLines, truncated: truncatedByBytes || truncatedByLines, truncatedByBytes, truncatedByLines, steps };
}

async function projectEvidence(root, directory, file, secret, accessible) {
  const category = /^(?:job\/[^/]+\/)?(artifacts|verifier|agent)\//.exec(file)?.[1]
    ?? (file.startsWith('job/') || file === 'events.jsonl' || file === 'console.log' ? 'job' : 'other');
  let bytes = null;
  try {
    if (accessible) bytes = (await verifiedPath(root, `${directory}/${file}`)).stat.size;
  }
  catch { /* Evidence can disappear after it was listed. */ }
  return { path: redact(file, secret), bytes, category };
}

async function atomicText(file, value) {
  const temp = `${file}.${randomUUID()}.tmp`;
  await fs.writeFile(temp, value, { mode: 0o600 });
  await fs.rename(temp, file);
}
const atomic = (file, value) => atomicText(file, JSON.stringify(value, null, 2));
// fs.Dir cannot scan an existing descriptor; Harbor's POSIX Python runtime
// can scan the verified descriptor and open every child directory relative to it.
const scanDirectory = String.raw`
import errno, json, os, stat, sys

strict = sys.argv[2] == 'strict'
flags = os.O_RDONLY | os.O_DIRECTORY | os.O_NOFOLLOW
limit = int(sys.argv[3])
files = []

def unsafe():
    if strict:
        sys.exit(3)

def walk(fd, prefix):
    with os.scandir(fd) as entries:
        for entry in entries:
            name = entry.name
            relative = prefix + '/' + name if prefix else name
            try:
                relative.encode('utf-8')
                if '\\' in name:
                    unsafe()
                    continue
                before = os.stat(name, dir_fd=fd, follow_symlinks=False)
                if stat.S_ISREG(before.st_mode):
                    if len(files) >= limit:
                        sys.exit(4)
                    files.append(relative)
                elif stat.S_ISDIR(before.st_mode):
                    child = os.open(name, flags, dir_fd=fd)
                    try:
                        after = os.fstat(child)
                        if (before.st_dev, before.st_ino) == (after.st_dev, after.st_ino):
                            walk(child, relative)
                        else:
                            unsafe()
                    finally:
                        os.close(child)
                else:
                    unsafe()
            except UnicodeError:
                unsafe()
            except OSError as error:
                if error.errno not in (errno.ENOENT, errno.ENOTDIR, errno.ELOOP):
                    raise
                unsafe()

walk(3, sys.argv[1])
print(json.dumps(files))
`;

async function listFiles(root, directory = '', prefix = '', found = [], strict = false) {
  const relativeDirectory = [directory, prefix].filter(Boolean).join('/');
  const before = await verifiedPath(root, relativeDirectory, true);
  const handle = await fs.open(before.full, directoryFlags);
  try {
    const opened = await handle.stat();
    const after = await verifiedPath(root, relativeDirectory, true);
    if (!opened.isDirectory() || !sameFile(opened, before.stat) || !sameFile(opened, after.stat)) throw unsafeStoragePath();
    const files = await new Promise((resolve, reject) => {
      const child = spawn('python3', ['-I', '-S', '-c', scanDirectory, prefix, strict ? 'strict' : 'skip', String(2000 - found.length)], {
        stdio: ['ignore', 'pipe', 'ignore', handle.fd],
      });
      const chunks = [];
      child.stdout.setEncoding('utf8').on('data', chunk => chunks.push(chunk));
      child.once('error', reject);
      child.once('close', code => {
        if (code === 3) reject(unsafeStoragePath());
        else if (code === 4) reject(new Error('文件数超过 2000'));
        else if (code !== 0) reject(new Error('无法读取存储目录'));
        else {
          try { resolve(JSON.parse(chunks.join(''))); } catch (error) { reject(error); }
        }
      });
    });
    found.push(...files);
  } finally { await handle.close(); }
  return found.sort();
}
export async function filesIn(root, prefix = '', found = []) {
  return listFiles(await fs.realpath(root), '', prefix, found);
}
async function copyTask(root, directory, destination, edits = {}) {
  const list = await listFiles(root, directory, '', [], true);
  for (const required of ['instruction.md', 'task.toml', 'environment/Dockerfile', 'tests/test.sh']) {
    if (!list.includes(required)) throw new Error(`任务缺少 ${required}`);
  }
  for (const file of Object.keys(edits)) {
    cleanRelative(file);
    if (!list.includes(file)) throw new Error(`只能编辑当前版本中已有的文件：${file}`);
  }
  let total = 0;
  for (const file of list) {
    if (forbiddenFile.test(file)) throw new Error(`题目包不能包含凭证文件：${file}`);
    const source = await readStorageFile(root, [directory, file].filter(Boolean).join('/'), evidenceTextLimit);
    const data = Object.hasOwn(edits, file) ? Buffer.from(edits[file], 'utf8') : source.data;
    if (!data) throw new Error('任务包上限为 16 MiB，单文件上限为 2 MiB');
    total += data.length;
    if (data.length > evidenceTextLimit || total > 16 * 1024 * 1024) throw new Error('任务包上限为 16 MiB，单文件上限为 2 MiB');
    if (secretPattern.test(data.toString('utf8'))) throw new Error(`题目包包含疑似凭证：${file}`);
    await fs.mkdir(path.dirname(path.join(destination, file)), { recursive: true, mode: 0o700 });
    await fs.writeFile(path.join(destination, file), data, { mode: source.mode & 0o777 });
  }
  return list;
}
function evidenceNames(files, secret) {
  const names = new Map();
  for (const file of files) {
    const display = redact(file, secret);
    names.set(display, names.has(display) ? null : file);
  }
  return names;
}

async function scrubEvidence(root, directory, files, secret, trialFile = null) {
  let trialText = null;
  for (const file of files) {
    const relative = `${directory}/${file}`;
    const limit = isTrialResult(file) ? trialResultLimit : collectionScrubLimit;
    const { data } = await readStorageFile(root, relative, limit);
    if (!data || data.includes(0)) continue;
    const original = data.toString('utf8');
    if (file === trialFile) trialText = original;
    const sanitized = redactEvidenceText(original, file, secret);
    if (original !== sanitized) await atomicText((await verifiedPath(root, relative)).full, sanitized);
  }
  return trialText;
}

function sanitizeRun(run, secret) {
  const sanitized = { ...run };
  for (const field of ['error', 'errorKind', 'events', 'evidence', 'log', 'timings', 'verifierMode']) {
    if (Object.hasOwn(run, field)) sanitized[field] = redactJSON(run[field], secret);
  }
  return sanitized;
}

function captureConsole(run, secret) {
  let pending = '';
  return (chunk, final = false) => {
    const clean = stripControls(pending + chunk);
    const control = final ? '' : clean.match(/\u001b(?:\[[0-?]*[ -/]*)?$/)?.[0] ?? '';
    const text = redactLiteral(clean.slice(0, clean.length - control.length), secret);
    let held = 0;
    if (!final) {
      held = text.match(/\b(?:s|sk(?:-[A-Za-z0-9_-]*)?)$/)?.[0].length ?? 0;
      for (let length = Math.min(text.length, (secret?.length ?? 0) - 1); length > held; length--) {
        if (text.endsWith(secret.slice(0, length))) { held = length; break; }
      }
    }
    const end = text.length - held;
    pending = text.slice(end);
    // Keep enough of a long token to recognize and redact it without growing the buffer indefinitely.
    const tailLimit = Math.max(20, secret?.length ?? 0);
    if (pending.length > 3 + tailLimit) pending = 'sk-' + pending.slice(-tailLimit);
    pending += control;
    const log = run.log + redact(text.slice(0, end), secret);
    if (log.length > consoleLogLimit) run.logTruncated = true;
    run.log = log.slice(-consoleLogLimit);
  };
}

export class Playground {
  constructor(root, host = null) { this.host = host; this.root = root; this.queue = Promise.resolve(); this.active = new Map(); this.closed = false; }
  exclusive(fn) { const pending = this.queue.then(fn); this.queue = pending.catch(() => {}); return pending; }
  async init() {
    await fs.mkdir(this.root, { recursive: true, mode: 0o700 });
    this.storageRoot = await fs.realpath(this.root);
    this.stateFile = path.join(this.storageRoot, 'state.json');
    const saved = await readStorageFile(this.storageRoot, 'state.json', Infinity).catch(error => {
      if (error.code === 'ENOENT') return null;
      throw error;
    });
    if (saved) this.state = JSON.parse(saved.data.toString('utf8'));
    else {
      this.state = { schema: 1, revision: 0, tasks: [], runs: [], settings: { harbor: 'harbor', provider: 'deepseek-official', baseURL: '', model: 'deepseek-flash', contextWindow: 32768, maxTokens: 8192, timeout: 900, budget: 1 } };

    }
    if (this.state.schema !== 1 || !Array.isArray(this.state.tasks) || !Array.isArray(this.state.runs)) throw new Error('评测历史格式不受支持；原数据已保留');
    for (const seed of SEEDS) {
      if (this.state.tasks.some(task => task.id === seed.id)) continue;
      const version = { id: randomUUID(), label: 'v1', createdAt: new Date().toISOString(), rule: { key: 'reward', threshold: 1 }, note: '初始 Harbor 任务', files: [] };
      version.files = await copyTask(await fs.realpath(path.join(packageDir, 'seeds', seed.id)), '', this.versionPath(seed.id, version.id));
      this.state.tasks.push({ ...seed, source: `seeds/${seed.id}`, versions: [version] });
    }
    for (const run of this.state.runs) if (isActiveRun(run)) {
      const directory = this.runDirectory(run), secret = this.runSecret(run);
      const files = await optionalStorage(() => listFiles(this.storageRoot, directory));
      if (files) {
        await scrubEvidence(this.storageRoot, directory, files, secret);
        run.evidence = files.map(file => redact(file, secret));
      }
      await this.progress(run);
      run.status = 'interrupted'; run.executionStatus = 'interrupted'; run.error = '宿主重启或插件卸载中断了运行；请检查保留的 Harbor 输出后重跑。'; run.finishedAt = new Date().toISOString();
    }
    for (const run of this.state.runs) await this.refreshTrajectoryUsage(run);
    await this.save();
  }
  async refreshTrajectoryUsage(run) {
    if (run.agent !== "dsh") return;
    const file = run.evidence?.find(file => file.endsWith("/agent/trajectory.json"));
    if (!file) return;
    try {
      const data = await projectionText(this.storageRoot, `${this.runDirectory(run)}/${file}`);
      const value = data && JSON.parse(data.text);
      if (value?.extra?.usage_semantics !== "prompt-includes-cache") return;
      const metrics = value.final_metrics || {};
      run.usage = { inputTokens: finiteOrNull(metrics.total_prompt_tokens), outputTokens: finiteOrNull(metrics.total_completion_tokens), cacheTokens: finiteOrNull(metrics.total_cached_tokens), costUsd: finiteOrNull(metrics.total_cost_usd) };
      run.usageSource = "dsh-atif";
    } catch { /* Keep the original result counters if derived evidence is unavailable. */ }
  }
  async save() {
    for (const run of this.state.runs) {
      run.logTruncated ??= false;
      Object.assign(run, sanitizeRun(run, this.runSecret(run)));
    }
    this.state.revision++;
    await atomic(this.stateFile, this.state);
  }
  taskDirectory(id, version) { return cleanRelative(`tasks/${id}/${version}`); }
  versionPath(id, version) { return path.join(this.storageRoot, this.taskDirectory(id, version)); }
  runDirectory(run) { return cleanRelative(`runs/${run.id}`); }
  runSecret(run) { return this.active.get(run.id)?.secret ?? process.env.DSH_PLAYGROUND_API_KEY; }
  task(id) { const item = this.state.tasks.find(t => t.id === id); if (!item) throw new Error('任务不存在'); return item; }
  version(id, version) { const v = this.task(id).versions.find(v => v.id === version); if (!v) throw new Error('任务版本不存在'); return v; }
  run(id) { const r = this.state.runs.find(r => r.id === id); if (!r) throw new Error('运行不存在'); return r; }
  snapshot() {
    const snapshot = structuredClone(this.state);
    snapshot.runs = snapshot.runs.map(run => {
      delete run.log; delete run.evidence;
      return sanitizeRun(run, this.runSecret(run));
    });
    return snapshot;
  }
  async hostRoute(settings) {
    const llm = this.host?.get('llm');
    if (!llm || !llm.listProviders().some(item => item.id === settings.hostProvider)) throw new Error('宿主模型路由未启用');
    if (!(await llm.listModels(settings.hostProvider)).some(item => item.id === settings.model)) throw new Error('模型不在所选宿主路由中');
    const info = await llm.resolveModelInfo(settings.hostProvider, settings.model);
    if (!info || info.provider !== settings.hostProvider || info.id !== settings.model) throw new Error('宿主模型元数据已变化，请重新检查路由');
    if (info.context?.maxOutputTokens && settings.maxTokens > info.context.maxOutputTokens) throw new Error('输出上限超过宿主模型支持范围');
    return { ...info, context: { ...info.context, defaultMaxTokens: settings.maxTokens, maxOutputTokens: settings.maxTokens }, inputModalities: ['text'] };
  }
  async probe(harborCommand = this.state.settings.harbor) {
    const check = async (command, args) => { try { const r = await exec(command, args, { timeout: 12000, maxBuffer: 120000, env: this.processEnv() }); return { ok: true, detail: redact(r.stdout.trim(), process.env.DSH_PLAYGROUND_API_KEY).slice(0, 500) }; } catch (e) { return { ok: false, detail: redact(e.message, process.env.DSH_PLAYGROUND_API_KEY).slice(0, 500) }; } };
    const [harbor, docker] = await Promise.all([check(harborCommand, ['--version']), check('docker', ['info', '--format', '{{.ServerVersion}}'])]);
    let credential = Boolean(process.env.DSH_PLAYGROUND_API_KEY), credentialError = null;
    if (this.state.settings.provider === 'host') {
      try { await this.hostRoute(this.state.settings); credential = true; }
      catch (error) { credential = false; credentialError = error.message; }
    }
    const hostProviders = this.host?.get('llm')?.listProviders() || [];
    return { harbor, docker, credential, credentialError, hostProviders, dsh: { version: '0.2.3-alpha.2', provider: this.state.settings.provider ?? 'deepseek-official', adapter: '随包提供的 Harbor 自定义 agent；在隔离容器内安装固定版本 DSH，并输出原生日志和 ATIF 轨迹。' } };
  }
  processEnv(secret, credentialName = 'DSH_PLAYGROUND_API_KEY') {
    const env = {};
    for (const key of ['PATH', 'HOME', 'USER', 'TMPDIR', 'LANG', 'DOCKER_HOST', 'DOCKER_CONTEXT', 'DOCKER_CONFIG']) if (process.env[key]) env[key] = process.env[key];
    env.PYTHONPATH = path.join(packageDir, 'adapter'); env.PYTHONUNBUFFERED = '1'; env.PYTHONDONTWRITEBYTECODE = '1';
    if (secret) env[credentialName] = secret;
    return env;
  }
  async importTask(input) {
    const source = text(input.path, 'Harbor 任务目录', 4096);
    if (!path.isAbsolute(source)) throw new Error('请提供绝对路径');
    const title = text(input.title, '任务名称');
    return this.exclusive(async () => {
      const id = randomUUID(); const version = { id: randomUUID(), label: 'v1', note: '', createdAt: new Date().toISOString(), rule: { key: 'reward', threshold: 1 } };
      const selected = await fs.lstat(source);
      if (!selected.isDirectory()) throw unsafeStoragePath();
      const canonical = await fs.realpath(source);
      if (!sameFile(selected, (await verifiedPath(canonical, '', true)).stat)) throw unsafeStoragePath();
      version.files = await copyTask(canonical, '', this.versionPath(id, version.id));
      this.state.tasks.push({ id, title, source, versions: [version], calibration: null }); await this.save(); return this.snapshot();
    });
  }
  async newVersion(input) {
    return this.exclusive(async () => {
      const task = this.task(input.taskId), base = this.version(input.taskId, input.versionId);
      if (input.expectedRevision !== this.state.revision) throw new Error('其他页面已更新数据，请刷新后重新保存');
      const edits = input.edits || {};
      if (typeof edits !== 'object' || Array.isArray(edits) || Object.values(edits).some(v => typeof v !== 'string')) throw new Error('文件内容必须是文本');
      const v = { id: randomUUID(), label: text(input.label, '版本名称', 80), note: typeof input.note === 'string' ? input.note.slice(0, 1000) : '', createdAt: new Date().toISOString(), rule: ruleOf(input.rule) };
      if (task.versions.some(old => old.label === v.label)) throw new Error('版本名称已存在');
      v.files = await copyTask(this.storageRoot, this.taskDirectory(task.id, base.id), this.versionPath(task.id, v.id), edits);
      task.versions.push(v); await this.save(); return this.snapshot();
    });
  }
  async taskFile(input) {
    const v = this.version(input.taskId, input.versionId); const file = cleanRelative(input.file);
    if (!v.files.includes(file)) throw new Error('文件不在此版本中');
    const { data } = await readStorageFile(this.storageRoot, `${this.taskDirectory(input.taskId, v.id)}/${file}`, evidenceTextLimit);
    if (!data) throw new Error('任务文件超过 2 MiB');
    return { file, text: data.toString('utf8') };
  }
  async configure(input) {
    const harbor = text(input.harbor, 'Harbor 可执行程序', 4096);
    if (harbor !== 'harbor' && !path.isAbsolute(harbor)) throw new Error('Harbor 必须是绝对程序路径或 harbor');
    const model = text(input.model, '模型', 120);
    if (!/^[A-Za-z0-9][A-Za-z0-9._:/-]*$/.test(model)) throw new Error('模型 ID 格式无效');
    const provider = input.provider ?? this.state.settings.provider ?? 'deepseek-official';
    if (!['deepseek-official', 'openai-compatible', 'host'].includes(provider)) throw new Error('请选择受支持的模型路由');
    let baseURL = '';
    if (provider === 'openai-compatible') {
      const url = new URL(text(input.baseURL, 'API 地址', 2048));
      if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash) throw new Error('API 地址必须为不含凭证或查询参数的 HTTPS URL');
      baseURL = url.href.replace(/\/$/, '');
    }
    const contextWindow = number(input.contextWindow ?? this.state.settings.contextWindow ?? 32768, '上下文窗口', 4096, 2000000);
    const maxTokens = number(input.maxTokens ?? this.state.settings.maxTokens ?? 8192, '单次输出上限', 256, contextWindow);
    const settings = { harbor, provider, baseURL, model, contextWindow, maxTokens, timeout: number(input.timeout, '执行时限（秒）', 30, 900), budget: number(input.budget, '确认预算（美元）', 0.01, 1000) };
    if (provider === 'host') {
      settings.hostProvider = text(input.hostProvider, '宿主路由', 120);
      const model = await this.hostRoute(settings);
      settings.transport = 'native-llm';
      settings.contextWindow = model.context?.contextWindow || settings.contextWindow;
    }
    return this.exclusive(async () => { this.state.settings = settings; await this.save(); return this.snapshot(); });
  }
  async start(input, human = false) {
    if (!human) throw new Error('运行必须由用户在评测工作台明确确认；agent 工具不能启动或确认预算');
    if (!['oracle', 'nop', 'dsh'].includes(input.agent)) throw new Error('不支持的运行器');
    if (input.confirm !== true || (input.agent === 'dsh' && input.budgetConfirmed !== true)) throw new Error('请先确认本次运行及模型预算');
    return this.exclusive(async () => {
      if (this.closed) throw new Error('插件正在卸载');
      if (this.active.size) throw new Error('当前已有运行，请等待完成或停止后再试');
      const task = this.task(input.taskId), version = this.version(task.id, input.versionId);
      if (input.expectedRevision !== this.state.revision) throw new Error('运行配置或题目版本已更新，请刷新后重新确认');
      const previous = input.rerunOf ? this.run(input.rerunOf) : null;
      if (previous && (previous.taskId !== task.id || previous.versionId !== version.id || previous.agent !== input.agent)) throw new Error('重跑必须使用原任务版本和运行器');
      const settings = structuredClone(previous?.settings || this.state.settings);
      const deps = await this.probe(settings.harbor);
      if (this.closed) throw new Error('插件正在卸载');
      if (!deps.harbor.ok || !deps.docker.ok) throw new Error('Harbor 或 Docker 尚不可用，请查看运行环境');
      let secret = input.agent === 'dsh' ? process.env.DSH_PLAYGROUND_API_KEY : undefined;
      const nativeHost = input.agent === 'dsh' && settings.provider === 'host';
      if (nativeHost && settings.transport !== 'native-llm') throw new Error('旧宿主直连配置不能用于原生转发，请重新保存配置并新建评测');
      const modelInfo = nativeHost ? await this.hostRoute(settings) : null;
      if (input.agent === 'dsh' && !nativeHost && !secret) throw new Error('宿主尚未配置 DSH_PLAYGROUND_API_KEY；凭证只能在宿主环境配置');
      const id = randomUUID();
      await fs.mkdir(path.join(this.storageRoot, 'runs'), { recursive: true, mode: 0o700 });
      const { full: runsDirectory } = await verifiedPath(this.storageRoot, 'runs', true);
      const directory = path.join(runsDirectory, id);
      const taskDirectory = await verifiedPath(this.storageRoot, this.taskDirectory(task.id, version.id), true);
      await fs.mkdir(directory, { mode: 0o700 });
      const run = { id, taskId: task.id, title: task.title, versionId: version.id, versionLabel: version.label, agent: input.agent, settings, harborVersion: deps.harbor.detail, rule: structuredClone(previous?.rule || version.rule), phase: 'queued', events: [], usage: null, status: 'starting', reward: null, createdAt: new Date().toISOString(), finishedAt: null, error: null, rerunOf: input.rerunOf || null, log: '', evidence: [] };
      const relay = nativeHost ? await startModelRelay(this.host.get('llm'), settings, id) : null;
      if (relay) secret = relay.token;
      try {
        const agent = input.agent === 'dsh' ? { import_path: 'dsh_playground:DshAgent', model_name: settings.model, skip_model_parsing: true, kwargs: { timeout_sec: settings.timeout, provider: settings.provider ?? 'deepseek-official', endpoint: settings.baseURL ?? '', context_window: settings.contextWindow ?? 32768, max_tokens: settings.maxTokens ?? 8192, ...(relay ? { relay_url: relay.url, host_provider: settings.hostProvider, model_info: modelInfo } : {}) }, override_timeout_sec: settings.timeout, override_setup_timeout_sec: 600 } : { name: input.agent };
        const config = { schema_version: 1, job_name: 'job', jobs_dir: directory, n_attempts: 1, n_concurrent_trials: 1, retry: { max_retries: 0 }, environment: { type: 'docker', delete: true }, agents: [agent], tasks: [{ path: taskDirectory.full }] };
        const configPath = path.join(directory, 'job.json'); await atomic(configPath, config);
        this.state.runs.unshift(run); await this.save();
        if (this.closed) {
          run.status = 'interrupted'; run.error = '插件卸载中断准备'; run.finishedAt = new Date().toISOString();
          await this.save(); await relay?.close(); return this.snapshot();
        }
        const child = spawn(settings.harbor, ['run', '--config', configPath, '--plugin', 'playground_events:PlaygroundEvents'], { cwd: directory, env: this.processEnv(secret, relay ? 'DSH_PLAYGROUND_RELAY_TOKEN' : 'DSH_PLAYGROUND_API_KEY'), stdio: ['ignore', 'pipe', 'pipe'], detached: process.platform !== 'win32' });
        let done; const settled = new Promise(resolve => { done = resolve; });
        this.active.set(id, { child, settled, stopReason: null, secret, relay });
        run.status = 'running';
        for (const stream of [child.stdout, child.stderr]) {
          const capture = captureConsole(run, this.runSecret(run));
          stream.setEncoding('utf8').on('data', capture).once('end', () => capture('', true));
        }
        let spawnError = null; child.once('error', e => { spawnError = e.message; });
        child.once('close', (code, signal) => {
          this.exclusive(async () => {
            const active = this.active.get(id);
            clearTimeout(active?.killTimer);
            try {
              const { results, trialText } = await this.collect(run);
              if (results.length === 1) {
                let trial;
                try { trial = trialText && JSON.parse(trialText); } catch { /* Report an invalid result without raw JSON in the error. */ }
                if (!isRecord(trial)) throw new Error('Harbor trial 结果无法解析或超过 16 MiB');
                Object.assign(run, sanitizeRun(classify(trial, run.rule), this.runSecret(run)));
                run.usage = trial.agent_result ? { inputTokens: trial.agent_result.n_input_tokens ?? null, outputTokens: trial.agent_result.n_output_tokens ?? null, cacheTokens: trial.agent_result.n_cache_tokens ?? null, costUsd: trial.agent_result.cost_usd ?? null } : null;
                run.timings = { environment: trial.environment_setup, setup: trial.agent_setup, agent: trial.agent_execution, verifier: trial.verifier };
                run.verifierMode = trial.verifier_environment_mode;
              } else {
                run.status = 'error'; run.error = redact(spawnError || `Harbor 退出：${code ?? signal}；预期一个 trial 结果，实际 ${results.length} 个`, this.runSecret(run));
              }
              if ((spawnError || code !== 0) && ['passed', 'failed'].includes(run.status)) { run.status = 'error'; run.error = redact(spawnError || `Harbor 退出：${code ?? signal}`, this.runSecret(run)); run.reward = null; }
            } catch (e) { run.status = 'error'; run.error = redact(e.message, this.runSecret(run)); }
            if (active?.stopReason) { run.status = active.stopStatus; run.error = active.stopReason; }
            if (!['passed', 'failed'].includes(run.status)) run.reward = null;
            run.executionStatus = ['passed', 'failed'].includes(run.status) ? 'completed' : run.status;
            run.finishedAt = new Date().toISOString();
            await this.refreshTrajectoryUsage(run);
            await this.save();
          }).catch(error => {
            run.status = 'error'; run.error = `无法保存运行结果：${redact(error.message, this.runSecret(run))}`;
          }).finally(async () => { await relay?.close(); this.active.delete(id); done(); });
        });
        await this.save();
        return this.snapshot();
      } catch (error) { await relay?.close(); throw error; }
    });
  }
  async collect(run) {
    const directory = this.runDirectory(run), secret = this.runSecret(run);
    await this.progress(run);
    const list = await listFiles(this.storageRoot, directory);
    const results = list.filter(isTrialResult);
    const trialFile = results.length === 1 ? results[0] : null;
    const trialText = await scrubEvidence(this.storageRoot, directory, list, secret, trialFile);
    const parent = await verifiedPath(this.storageRoot, directory, true);
    await atomicText(path.join(parent.full, 'console.log'), redact(run.log, secret));
    run.evidence = [...new Set([...list, 'console.log'])].map(file => redact(file, secret));
    return { results, trialText };
  }
  async stop(id, human = false) {
    if (!human) throw new Error('只能由用户停止运行');
    const active = this.active.get(id); if (!active) throw new Error('此运行已结束');
    active.stopReason = '用户停止运行'; active.stopStatus = 'cancelled'; this.run(id).status = 'stopping';
    await active.relay?.close();
    this.signal(active.child, 'SIGINT');
    active.killTimer ??= setTimeout(() => this.signal(active.child, 'SIGKILL'), 20000);
    await this.exclusive(() => this.save()); return this.snapshot();
  }
  signal(child, signal) { try { if (child.pid && process.platform !== 'win32') process.kill(-child.pid, signal); else child.kill(signal); } catch (e) { if (e.code !== 'ESRCH') throw e; } }
  async evidence(input) {
    const run = this.run(input.runId), directory = this.runDirectory(run), secret = this.runSecret(run);
    const file = redact(cleanRelative(input.file), secret);
    const all = await optionalStorage(() => listFiles(this.storageRoot, directory));
    const original = all && evidenceNames(all, secret).get(file);
    if (!original) throw new Error('产物不存在');
    const read = await optionalStorage(() => readStorageFile(this.storageRoot, `${directory}/${original}`, evidenceTextLimit));
    if (!read) throw new Error('产物不存在');
    const { data, bytes } = read;
    if (!data) return { file, text: `文件大小 ${bytes} 字节，超过在线文本查看上限。`, bytes, unavailable: true };
    let text = data.toString('utf8');
    if (isActiveRun(run) && isTrialTrace(original)) text = completeLines(text);
    if (text.includes('\0')) return { file, text: '此文件为二进制产物，不能作为文本显示。', bytes, unavailable: true };
    return { file, text: redactEvidenceText(text, original, secret), bytes };
  }
  async progress(run) {
    const phases = { start: 'preparing', 'environment-start': 'preparing', 'agent-start': 'executing', 'agent-end': 'executed', 'verification-start': 'grading', end: 'finished', cancel: 'stopping' };
    const secret = this.runSecret(run);
    const events = [];
    let phase = run.phase;
    const visit = line => {
      if (!line.trim()) return;
      try {
        const entry = JSON.parse(line);
        if (typeof entry?.event !== 'string' || typeof entry.timestamp !== 'string' || !Number.isFinite(Date.parse(entry.timestamp))) return;
        events.push(redactJSON(entry, secret));
        if (Object.hasOwn(phases, entry.event)) phase = phases[entry.event];
      } catch { /* A damaged record must not hide subsequent events. */ }
    };
    const read = await optionalStorage(() => readEventLines(this.storageRoot, `${this.runDirectory(run)}/events.jsonl`, visit));
    if (!read) return;
    run.events = events;
    if (phase !== undefined) run.phase = phase;
  }
  async detail(id) {
    const run = this.run(id), directory = this.runDirectory(run), secret = this.runSecret(run);
    if (this.active.has(id)) await this.progress(run);
    const files = (await optionalStorage(() => listFiles(this.storageRoot, directory))) ?? [];
    const names = evidenceNames(files, secret);
    const entries = (isActiveRun(run) ? files : run.evidence).map(file => {
      const display = redact(file, secret);
      return { display, original: names.has(display) ? names.get(display) : file };
    });
    const originals = entries.map(entry => entry.original).filter(Boolean);
    const summaryFile = originals.find(file => /^job\/[^/]+\/verifier\/details\.json$/.test(file));
    let verification = null;
    if (summaryFile) {
      const file = redact(summaryFile, secret);
      try {
        const data = await projectionText(this.storageRoot, `${directory}/${summaryFile}`);
        if (!data) throw new Error('验证详情不可读');
        const value = JSON.parse(data.text);
        verification = { file, reason: redactedString(value?.error, secret), checks: Array.isArray(value?.checks) ? value.checks.filter(item => typeof item === 'string').map(item => redact(item, secret)) : [] };
      } catch { verification = { file, reason: '验证详情无法解析，请打开原始证据文件。', checks: [] }; }
    }
    const results = originals.filter(isTrialResult);
    const traceFile = originals.find(isTrialTrace);
    const root = this.storageRoot;
    const [resultSummary, trace, evidenceMeta] = await Promise.all([
      results.length === 1 ? projectResult(root, directory, results[0], secret) : null,
      traceFile ? projectTrace(root, directory, traceFile, secret, isActiveRun(run)) : null,
      Promise.all(entries.map(({ display, original }) => projectEvidence(root, directory, original ?? display, secret, original !== null))),
    ]);
    return { ...sanitizeRun(structuredClone(run), secret), evidence: entries.map(entry => entry.display), verification, resultSummary, trace, evidenceMeta };
  }
  async close() {
    this.closed = true;
    const running = [...this.active.values()];
    for (const entry of running) { entry.stopReason = '插件卸载中断运行'; entry.stopStatus = 'interrupted'; this.signal(entry.child, 'SIGINT'); entry.killTimer ??= setTimeout(() => this.signal(entry.child, 'SIGKILL'), 20000); }
    await Promise.all(running.map(r => r.relay?.close()));
    await Promise.all(running.map(r => r.settled)); await this.queue;
  }
  async action(input, human = false) {
    if (!input || typeof input !== 'object') throw new Error('请求无效');
    switch (input.action) {
      case 'state':
        await Promise.all([...this.active.keys()].map(id => this.progress(this.run(id))));
        return this.snapshot();
      case 'probe': return this.probe();
      case 'taskFile': return this.taskFile(input);
      case 'detail': return this.detail(input.runId);
      case 'evidence': return this.evidence(input);
      case 'import':
        if (!human) throw new Error('导入会授予新目录读取范围，只能由用户在界面操作');
        return this.importTask(input);
      case 'version': return this.newVersion(input);
      case 'configure':
        if (!human && input.harbor !== this.state.settings.harbor) throw new Error('可执行程序路径只能由用户在界面修改');
        return this.configure(input);
      case 'start': return this.start(input, human);
      case 'stop': return this.stop(input.runId, human);
      default: throw new Error('不支持的操作');
    }
  }
}

// Pure formatting, Markdown rendering, task.toml parsing, timing waterfall and diff utilities

export const ACTIVE_STATUSES = ['starting', 'running', 'stopping'];

export function isActiveStatus(status) {
  return ACTIVE_STATUSES.includes(status);
}

export function taskGroups(tasks) {
  const groups = { dailySuite: [], popularSuite: [], starterSuite: [], importedTasks: [] };
  for (const task of tasks) {
    const group = task.suite ?? (task.source === `seeds/${task.id}` ? 'starterSuite' : 'importedTasks');
    groups[group].push(task);
  }
  return Object.entries(groups).filter(([, items]) => items.length);
}

export function shortId(id) {
  if (!id || typeof id !== 'string') return '—';
  return id.slice(0, 8);
}

export function formatDurationMs(ms) {
  if (ms == null || !Number.isFinite(ms) || ms < 0) return '—';
  if (ms < 1000) return `${Math.round(ms)}ms`;
  const sec = ms / 1000;
  if (sec < 60) return `${sec < 10 ? sec.toFixed(1) : Math.round(sec)}s`;
  const m = Math.floor(sec / 60);
  const s = Math.round(sec % 60);
  if (m < 60) return `${m}m ${s}s`;
  const hr = Math.floor(m / 60);
  return `${hr}h ${m % 60}m`;
}

export function runElapsedMs(run, nowMs = Date.now()) {
  if (!run?.createdAt) return null;
  const start = Date.parse(run.createdAt);
  if (!Number.isFinite(start)) return null;
  const end = run.finishedAt ? Date.parse(run.finishedAt) : nowMs;
  if (!Number.isFinite(end)) return null;
  return Math.max(0, end - start);
}

export function formatDateTime(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString(undefined, {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export function formatTimeOnly(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleTimeString(undefined, {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export function formatRelativeTime(iso, nowMs = Date.now()) {
  if (!iso) return '—';
  const ts = Date.parse(iso);
  if (!Number.isFinite(ts)) return '—';
  const diffSec = Math.max(0, Math.round((nowMs - ts) / 1000));
  if (diffSec < 60) return `${diffSec}s`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h`;
  return formatDateTime(iso);
}

export function formatNumber(n) {
  if (n == null || !Number.isFinite(n)) return '—';
  return n.toLocaleString();
}

export function formatTokensPair(usage) {
  if (!usage) return '—';
  const hasIn = usage.inputTokens != null && Number.isFinite(usage.inputTokens);
  const hasOut = usage.outputTokens != null && Number.isFinite(usage.outputTokens);
  if (!hasIn && !hasOut) return '—';
  return `${hasIn ? formatNumber(usage.inputTokens) : '—'} / ${hasOut ? formatNumber(usage.outputTokens) : '—'}`;
}

export function formatCost(costUsd, unknownLabel) {
  if (costUsd == null || !Number.isFinite(costUsd)) return unknownLabel;
  if (costUsd === 0) return '$0.00';
  if (costUsd < 0.01) return `$${costUsd.toFixed(4)}`;
  return `$${costUsd.toFixed(3)}`;
}

export function formatBytes(bytes) {
  if (bytes == null || !Number.isFinite(bytes)) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function parseTimingRange(entry) {
  if (!entry || typeof entry !== 'object') return null;
  const start = entry.started_at ? Date.parse(entry.started_at) : NaN;
  const end = entry.finished_at ? Date.parse(entry.finished_at) : NaN;
  if (!Number.isFinite(start)) return null;
  const durationMs = Number.isFinite(end) ? Math.max(0, end - start) : null;
  return { start, end: Number.isFinite(end) ? end : null, durationMs, raw: entry };
}

export function buildWaterfallSpans(detail, t, nowMs = Date.now()) {
  if (!detail) return { spans: [], totalMs: 0, originMs: 0 };
  const originMs = Date.parse(detail.createdAt) || nowMs;
  const endMs = detail.finishedAt ? Date.parse(detail.finishedAt) : nowMs;
  const totalMs = Math.max(1, endMs - originMs);

  const stageDefs = [
    { id: 'stage:environment', key: 'environment', label: t('stageEnv'), tone: 'neutral', startEvent: 'environment-start', endEvent: 'agent-start' },
    { id: 'stage:setup', key: 'setup', label: t('stageSetup'), tone: 'muted', startEvent: null, endEvent: null },
    { id: 'stage:agent', key: 'agent', label: t('stageAgent'), tone: 'brand', startEvent: 'agent-start', endEvent: 'agent-end' },
    { id: 'stage:verifier', key: 'verifier', label: t('stageVerifier'), tone: detail.status === 'passed' ? 'success' : detail.status === 'failed' ? 'error' : 'warn', startEvent: 'verification-start', endEvent: 'end' },
  ];

  const eventMap = new Map();
  for (const ev of detail.events || []) {
    const parsedTs = ev?.timestamp ? Date.parse(ev.timestamp) : NaN;
    if (ev?.event && Number.isFinite(parsedTs) && !eventMap.has(ev.event)) {
      eventMap.set(ev.event, parsedTs);
    }
  }

  const spans = [];
  for (const def of stageDefs) {
    const timed = parseTimingRange(detail.timings?.[def.key]);
    if (timed) {
      const startOff = Math.max(0, timed.start - originMs);
      const dur = timed.durationMs ?? Math.max(0, nowMs - timed.start);
      spans.push({
        id: def.id,
        kind: 'stage',
        stageKey: def.key,
        label: def.label,
        tone: def.tone,
        startMs: timed.start,
        endMs: timed.end,
        durationMs: timed.durationMs,
        offsetPct: Math.min(98, (startOff / totalMs) * 100),
        widthPct: Math.max(2, Math.min(100 - (startOff / totalMs) * 100, (dur / totalMs) * 100)),
        payload: { stage: def.key, timing: timed.raw },
      });
    } else if (def.startEvent && eventMap.has(def.startEvent)) {
      const s = eventMap.get(def.startEvent);
      const e = (def.endEvent && eventMap.has(def.endEvent)) ? eventMap.get(def.endEvent) : (isActiveStatus(detail.status) ? nowMs : null);
      const dur = Number.isFinite(e) ? Math.max(0, e - s) : null;
      const startOff = Math.max(0, s - originMs);
      spans.push({
        id: def.id,
        kind: 'stage',
        stageKey: def.key,
        label: def.label,
        tone: def.tone,
        startMs: s,
        endMs: Number.isFinite(e) ? e : null,
        durationMs: dur,
        offsetPct: Math.min(98, (startOff / totalMs) * 100),
        widthPct: dur != null ? Math.max(2, Math.min(100 - (startOff / totalMs) * 100, (dur / totalMs) * 100)) : 2,
        payload: { stage: def.key, source: 'events.jsonl', startedAt: new Date(s).toISOString(), endedAt: Number.isFinite(e) ? new Date(e).toISOString() : null },
      });
    }
  }

  // Fallback to raw lifecycle events if no structured timing ranges exist yet
  if (!spans.length && detail.events?.length) {
    for (let i = 0; i < detail.events.length; i++) {
      const ev = detail.events[i];
      if (!ev?.event) continue;
      const s = ev.timestamp ? Date.parse(ev.timestamp) : NaN;
      const nextRaw = detail.events[i + 1]?.timestamp ? Date.parse(detail.events[i + 1].timestamp) : NaN;
      const next = Number.isFinite(nextRaw) ? nextRaw : (isActiveStatus(detail.status) ? nowMs : s);
      const dur = Number.isFinite(s) && Number.isFinite(next) ? Math.max(0, next - s) : null;
      const startOff = Number.isFinite(s) ? Math.max(0, s - originMs) : 0;
      spans.push({
        id: `event:${i}`,
        kind: 'event',
        stageKey: ev.event,
        label: t(ev.event) || ev.event,
        tone: ev.event === 'verification-start' ? 'warn' : ev.event === 'agent-start' ? 'brand' : 'neutral',
        startMs: Number.isFinite(s) ? s : null,
        endMs: Number.isFinite(next) ? next : null,
        durationMs: dur,
        offsetPct: Math.min(98, (startOff / totalMs) * 100),
        widthPct: dur != null ? Math.max(2, Math.min(100 - (startOff / totalMs) * 100, (dur / totalMs) * 100)) : 2,
        payload: ev,
      });
    }
  }

  return { spans, totalMs, originMs };
}

// Lightweight read-only parser for Harbor task.toml
export function parseTaskToml(text) {
  if (!text || typeof text !== 'string') return null;
  const spec = { version: null, metadata: {}, verifier: {}, agent: {}, environment: {}, artifacts: [] };
  let section = 'root';
  let inArtifacts = false;
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.replace(/#.*$/, '').trim();
    if (!line) continue;
    if (inArtifacts) {
      const strs = [...line.matchAll(/"([^"]+)"|'([^']+)'/g)].map(m => m[1] || m[2]);
      spec.artifacts.push(...strs);
      if (line.includes(']')) inArtifacts = false;
      continue;
    }
    const secMatch = line.match(/^\[([^\]]+)\]$/);
    if (secMatch) {
      section = secMatch[1].trim();
      continue;
    }
    const kv = line.match(/^([A-Za-z0-9_.-]+)\s*=\s*(.+)$/);
    if (!kv) continue;
    const key = kv[1];
    const valRaw = kv[2].trim();
    if (key === 'artifacts' && valRaw.startsWith('[')) {
      const strs = [...valRaw.matchAll(/"([^"]+)"|'([^']+)'/g)].map(m => m[1] || m[2]);
      spec.artifacts.push(...strs);
      if (!valRaw.includes(']')) inArtifacts = true;
      continue;
    }
    const unquoted = valRaw.replace(/^["']|["']$/g, '');
    if (section === 'root' && (key === 'version' || key === 'schema_version')) spec.version = unquoted;
    else if (section === 'metadata') spec.metadata[key] = unquoted;
    else if (section === 'verifier') spec.verifier[key] = unquoted;
    else if (section === 'agent') spec.agent[key] = unquoted;
    else if (section === 'environment') spec.environment[key] = unquoted;
  }
  return spec;
}

// Group relative file paths into folder tree buckets
export function groupFilesByFolder(paths) {
  const groups = new Map();
  for (const p of paths || []) {
    const idx = p.indexOf('/');
    const folder = idx === -1 ? '.' : p.slice(0, idx);
    if (!groups.has(folder)) groups.set(folder, []);
    groups.get(folder).push(p);
  }
  const order = ['.', 'environment', 'tests', 'solution'];
  return [...groups.entries()].sort((a, b) => {
    const ia = order.indexOf(a[0]);
    const ib = order.indexOf(b[0]);
    if (ia !== -1 || ib !== -1) return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
    return a[0].localeCompare(b[0]);
  });
}

// Safe inline Markdown formatting (code, bold) returning React elements
function renderInlineMd(text) {
  const parts = [];
  const regex = /(`[^`]+`|\*\*[^*]+\*\*)/g;
  let last = 0;
  let m;
  let k = 0;
  while ((m = regex.exec(text)) !== null) {
    if (m.index > last) parts.push(text.slice(last, m.index));
    const token = m[0];
    if (token.startsWith('`')) {
      parts.push(h('code', { key: k++, className: 'pg-inline-code' }, token.slice(1, -1)));
    } else if (token.startsWith('**')) {
      parts.push(h('strong', { key: k++ }, token.slice(2, -2)));
    }
    last = m.index + token.length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return parts;
}

// Lightweight safe block Markdown renderer for instruction.md
export function renderMarkdownBlocks(markdown) {
  if (!markdown) return null;
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  const isHeadingLine = (l) => /^(#{1,4})(?:\s+(.*))?$/.exec(l);
  const isUl = (l) => /^\s*[-*]\s+/.test(l);
  const isOl = (l) => /^\s*\d+\.\s+/.test(l);
  const blocks = [];
  let i = 0;
  let key = 0;
  while (i < lines.length) {
    const startIdx = i;
    const line = lines[i];
    if (!line.trim()) { i++; continue; }
    // Fenced code block
    if (line.trim().startsWith('```')) {
      const codeLines = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i++;
      }
      if (i < lines.length) i++;
      blocks.push(h('pre', { key: key++, className: 'pg-md-code' }, h('code', null, codeLines.join('\n'))));
      continue;
    }
    // Headings (handles empty heading lines without stalling)
    const heading = isHeadingLine(line);
    if (heading) {
      const content = (heading[2] || '').trim();
      if (content) {
        const level = Math.min(4, heading[1].length + 1);
        blocks.push(h(`h${level}`, { key: key++, className: `pg-md-h pg-md-h${level}` }, renderInlineMd(content)));
      }
      i++;
      continue;
    }
    // Unordered list
    if (isUl(line)) {
      const items = [];
      while (i < lines.length && isUl(lines[i])) {
        items.push(h('li', { key: items.length }, renderInlineMd(lines[i].replace(/^\s*[-*]\s+/, ''))));
        i++;
      }
      blocks.push(h('ul', { key: key++, className: 'pg-md-list' }, items));
      continue;
    }
    // Ordered list
    if (isOl(line)) {
      const items = [];
      while (i < lines.length && isOl(lines[i])) {
        items.push(h('li', { key: items.length }, renderInlineMd(lines[i].replace(/^\s*\d+\.\s+/, ''))));
        i++;
      }
      blocks.push(h('ol', { key: key++, className: 'pg-md-list' }, items));
      continue;
    }
    // Paragraph
    const para = [];
    while (i < lines.length && lines[i].trim() && !lines[i].trim().startsWith('```') && !isHeadingLine(lines[i]) && !isUl(lines[i]) && !isOl(lines[i])) {
      para.push(lines[i]);
      i++;
    }
    if (para.length) {
      blocks.push(h('p', { key: key++, className: 'pg-md-p' }, renderInlineMd(para.join(' '))));
    }
    if (i === startIdx) i++;
  }
  return blocks;
}

// Compact LCS line diff capped cleanly for browser responsiveness
export function computeLineDiff(textA, textB, maxLines = 400) {
  const fullA = (textA || '').split(/\r?\n/);
  const fullB = (textB || '').split(/\r?\n/);
  const exactEqual = (textA || '') === (textB || '');
  const a = fullA.slice(0, maxLines);
  const b = fullB.slice(0, maxLines);
  const m = a.length;
  const n = b.length;
  const dp = Array.from({ length: m + 1 }, () => new Uint16Array(n + 1));
  for (let i = m - 1; i >= 0; i--) {
    for (let j = n - 1; j >= 0; j--) {
      dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }
  const result = [];
  let i = 0;
  let j = 0;
  while (i < m && j < n) {
    if (a[i] === b[j]) {
      result.push({ type: 'same', lineA: i + 1, lineB: j + 1, text: a[i] });
      i++; j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      result.push({ type: 'del', lineA: i + 1, lineB: null, text: a[i] });
      i++;
    } else {
      result.push({ type: 'add', lineA: null, lineB: j + 1, text: b[j] });
      j++;
    }
  }
  while (i < m) { result.push({ type: 'del', lineA: i + 1, lineB: null, text: a[i] }); i++; }
  while (j < n) { result.push({ type: 'add', lineA: null, lineB: j + 1, text: b[j] }); j++; }
  const truncated = fullA.length > maxLines || fullB.length > maxLines;
  return { rows: result, truncated, exactEqual };
}

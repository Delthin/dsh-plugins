import { execFile } from 'node:child_process';
import { resolve4 } from 'node:dns/promises';
import { get } from 'node:https';
import { isIP } from 'node:net';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';

const run = promisify(execFile);
const maxSource = 128 * 1024 * 1024;
const maxClip = 8 * 1024 * 1024;
const formats = 'mov,mp4,m4a,3gp,3g2,mj2,matroska,webm,avi,mpeg,mpegts,mp3,wav,flac,ogg,aac,aiff';
const inputOptions = ['-protocol_whitelist','file','-format_whitelist',formats];

// Resolve once per hop, pin the connection to a public address and keep TLS hostname verification.
export function publicAddress(ip) {
  if (isIP(ip) !== 4) return false;
  const [a,b,c] = ip.split('.').map(Number);
  return a > 0 && a < 224 && ![10,127].includes(a) && !(a === 100 && b >= 64 && b < 128)
    && !(a === 169 && b === 254) && !(a === 172 && b >= 16 && b < 32)
    && !(a === 192 && [0,88,168].includes(b)) && !(a === 198 && [18,19,51].includes(b))
    && !(a === 203 && b === 0 && c === 113);
}

async function download(url, signal) {
  for (let hop = 0; hop <= 4; hop++) {
    if (url.protocol !== 'https:' || url.port || url.username || url.password) throw new Error('仅支持公网 HTTPS 媒体直链');
    const addresses = isIP(url.hostname) ? [url.hostname] : await resolve4(url.hostname);
    const address = addresses.find(publicAddress);
    if (!address) throw new Error('媒体地址必须指向公网');
    const response = await new Promise((resolve, reject) => {
      get(url, { agent: false, family: 4, signal, lookup: (_host, _opts, cb) => cb(null, address, 4) }, resolve).on('error', reject);
    });
    try {
      if ([301,302,303,307,308].includes(response.statusCode) && response.headers.location) {
        url = new URL(response.headers.location, url);
        continue;
      }
      if (response.statusCode !== 200) throw new Error('媒体下载失败：HTTP ' + response.statusCode);
      if (/text\/html/i.test(response.headers['content-type'])) throw new Error('请使用音视频直链或上传文件');
      const chunks = [];
      let size = 0;
      for await (const chunk of response) {
        size += chunk.length;
        if (size > maxSource) throw new Error('请选择不超过 128 MiB 的媒体');
        chunks.push(chunk);
      }
      return Buffer.concat(chunks);
    } finally { response.destroy(); }
  }
  throw new Error('媒体地址重定向过多');
}

async function sourceBytes(ctx, agent, source, signal) {
  const blocks = agent.session.snapshotEvents().filter(event => event.type === 'user/message' && event.data.source?.kind === 'user')
    .flatMap(event => event.data.content);
  const mentioned = blocks.some(b => b.type === 'text' && b.text.includes(source));
  if (/^https?:/i.test(source)) {
    if (!mentioned || source.length > 8192) throw new Error('只能读取用户在当前会话提供的直链');
    return download(new URL(source), signal);
  }
  const fs = ctx.fs;
  const cwd = await ctx.workingDirectory.ensure(agent, signal);
  const target = await fs.resolve(source, { cwd, signal });
  const attached = blocks.some(b => {
    if (b.type !== 'file') return false;
    const path = ctx.get('attachments')?.fileHostPath(b.attachment);
    return path && fs.processPathFromHostPath(path) === source;
  });
  const inWorkspace = fs.contains(await fs.resolve('.', { cwd, signal }), target);
  if (!attached && !inWorkspace && !(mentioned && source === fs.processPath(target))) throw new Error('请在会话中提供工作区外媒体的绝对路径');
  const info = await fs.stat(target, signal);
  if (info?.type !== 'file' || info.size > maxSource) throw new Error('请选择不超过 128 MiB 的媒体文件');
  return fs.readBytes(target, signal, maxSource);
}

export async function decode(bytes, { start = 0, seconds = 12, fps = 1, audio = true }, signal) {
  if (!Number.isFinite(start) || start < 0 || !Number.isFinite(seconds) || seconds <= 0 || seconds > 60 ||
      !Number.isFinite(fps) || fps < 0 || fps > 12 || fps * seconds > 48 || typeof audio !== 'boolean') {
    throw new Error('片段须在 60 秒内，0–12 帧/秒，最多 48 帧');
  }
  const folder = await mkdtemp(join(tmpdir(), 'codex-media-'));
  const file = join(folder, 'input');
  const flags = { signal, timeout: 30000, maxBuffer: maxClip, encoding: 'buffer', cwd: folder, env: { PATH: process.env.PATH } };
  try {
    await writeFile(file, bytes, { mode: 0o600, signal });
    const info = await run('ffprobe', ['-v','error',...inputOptions,'-show_entries','format=duration:stream=codec_type,width,height:stream_disposition=attached_pic','-of','json',file], flags);
    const { streams, format } = JSON.parse(info.stdout);
    const duration = Number(format.duration);
    const video = streams.find(s => s.codec_type === 'video' && !s.disposition?.attached_pic);
    const sound = streams.some(s => s.codec_type === 'audio');
    if (!Number.isFinite(duration) || start >= duration) throw new Error('时间超出媒体范围或无法确定时长');
    const length = Math.min(seconds, duration - start);
    const parts = [];
    const ffmpeg = async args => (await run('ffmpeg', ['-v','error','-nostdin','-threads','2',...inputOptions,'-ss',String(start),'-i',file,'-t',String(length),...args,'pipe:1'], flags)).stdout;
    let frames = 0;
    if (fps && video) {
      const jpeg = await ffmpeg(['-map','0:V:0','-an','-vf',`fps=${fps}:round=up,scale=768:768:force_original_aspect_ratio=decrease`,'-frames:v','48','-q:v','4','-f','mjpeg']);
      for (let pos = 0; pos < jpeg.length;) {
        const end = jpeg.indexOf('\xff\xd9', pos, 'latin1');
        if (end < 0) throw new Error('媒体帧不完整');
        parts.push({ type: 'input_text', text: `${(start + frames / fps).toFixed(3)} s` },
          { type: 'input_image', image_url: 'data:image/jpeg;base64,' + jpeg.subarray(pos,end + 2).toString('base64') });
        frames++;
        pos = end + 2;
      }
    }
    if (sound && audio) {
      const wav = await ffmpeg(['-vn','-ac','1','-ar','24000','-f','wav']);
      parts.push({ type: 'input_text', text: `Audio starts at ${start} s` }, { type: 'input_audio', audio_url: 'data:audio/wav;base64,' + wav.toString('base64') });
    }
    if (!parts.length) throw new Error('所选区间没有可用的画面或音轨');
    const summary = { duration, start, seconds: length, frames, audio: sound && audio };
    return { summary, parts };
  } catch (error) {
    signal.throwIfAborted();
    if (error.code === 'ENOENT') throw new Error('请将 ffmpeg 和 ffprobe 安装到 DSH 的 PATH');
    if (error.cmd || error.code === 'ERR_CHILD_PROCESS_STDIO_MAXBUFFER') throw new Error('无法解码，请缩短片段或换用 MP4、WebM、WAV 或 MP3');
    throw error;
  } finally { await rm(folder, { recursive: true, force: true }); }
}

export const output = { schema: { type: 'object', additionalProperties: true }, render: (_args, value) => [{ type: 'text', text: JSON.stringify(value) }] };

export function registerMedia(ctx, route) {
  // Bytes stay out of the transcript and PTC. Attach only to committed, successful call IDs.
  const clips = new Map();
  const clear = id => clips.delete(id);
  ctx.on('agent/disposed', ({ agent }) => clear(agent.id));
  ctx.on('session/event', (session, event) => { if (event.type === 'turn/end') clear(session.id); });
  ctx.inject(['tools','fs','workingDirectory'], scope => {
    scope.effect(() => scope.tools.register({
      name: 'read_media',
      description: 'Read video frames and original audio on GPT-6.3 Astra. Pass a user-provided public HTTPS direct media URL, a local file, or the saved path of a file attachment. Returns duration and sends media to your next model step. Inspect the result. Seek and increase fps to review details. Max 128 MiB, 60s, 48 frames per call.',
      parameters: { type: 'object', additionalProperties: false, required: ['source'], properties: {
        source: { type: 'string' }, start: { type: 'number', description: 'Start in seconds, default 0.' },
        seconds: { type: 'number', description: 'Duration, default 12.' }, fps: { type: 'number', description: '0 for audio only, 1 by default, up to 12.' },
        audio: { type: 'boolean', description: 'Include audio if present (default true).' },
      } },
      output,
      async execute(args, exec) {
        const agent = exec.agent;
        const model = agent?.session.requestHeader()?.config;
        const provider = route()?.provider;
        if (!provider || model?.provider !== provider || model.model !== 'gpt-6.3-astra') throw new Error('请先切换到已配置的 GPT-6.3 Astra');
        if (typeof args.source !== 'string' || !args.source.trim()) throw new Error('缺少媒体地址');
        const signal = AbortSignal.any([exec.signal, AbortSignal.timeout(90000)]);
        const bytes = await sourceBytes(scope, agent, args.source, signal);
        const { summary, parts } = await decode(bytes, args, signal);
        signal.throwIfAborted();
        const call = exec.rootCallId ?? exec.callId;
        const entries = clips.get(agent.id) ?? new Map();
        const previous = entries.get(call);
        const size = (previous?.size ?? 0) + parts.reduce((n, part) => n + (part.image_url ?? part.audio_url ?? part.text).length, 0);
        if (size > 20 * 1024 * 1024) throw new Error('请在下一步单独读取片段');
        entries.delete(call);
        entries.set(call, { size, parts: [...(previous?.parts ?? []), { type: 'input_text', text: JSON.stringify(summary) }, ...parts] });
        let total = 0;
        for (const [key, segment] of [...entries].reverse()) {
          total += segment.size;
          if (total > 24 * 1024 * 1024) entries.delete(key);
        }
        clips.set(agent.id, entries);
        return summary;
      },
    }));
  });
  return options => {
    const entries = clips.get(options.sessionId);
    if (!entries || options.model !== 'gpt-6.3-astra') return;
    const result = new Map();
    for (const msg of options.messages) {
      if (msg.role !== 'tool' || msg.isError || !entries.has(msg.toolCallId)) continue;
      const id = msg.toolCallId;
      for (const key of [id.split('|')[0], id.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0,64).replace(/_+$/, '')]) result.set(key, entries.get(id).parts);
    }
    return result.size ? result : undefined;
  };
}

import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { apply, Fence } from '../src/client.jsx';
import { IconCheck, IconChevronRight, IconClose, IconCopy, IconSearch } from '../src/icons.jsx';
import { commandsFor, emptyRecord, validateInput } from '../core.js';
import { getDefinition } from '../registry.js';
import { formatSubmissionText } from '../submission.js';
import westLake from './photos/west-lake.jpg';
import meadBefore from './photos/mead-2000.jpg';
import meadAfter from './photos/mead-2022.jpg';
import earthrise from './photos/earthrise.jpg';
import orbit from './photos/apollo-orbit.jpg';
import lockLunch from './photos/lock-lunch.png';
import extendVisit from './photos/extend-visit.png';
import reviewTrip from './photos/review-trip.png';
import frontView from './photos/x100v-front.jpg';
import gripView from './photos/x100v-grip.jpg';
import topView from './photos/x100v-top.jpg';
import backView from './photos/x100v-back.jpg';
import tiltView from './photos/x100v-tilt.jpg';
import logo from '../icon.svg';
import css from './playground.css';

const groups = TRIAL_GROUPS;
const samples = groups.flatMap(group => group.items);
const modes = { interactive: '交互', display: '展示', both: '并排对照' };
const views = ['display', 'interactive'];
const hasMode = (item, mode) => mode === 'both' ? item.display && item.interactive : item[mode];
const preferred = item => item.interactive ? 'interactive' : 'display';

// Register the plugin catalog, styles and locale, but keep the DSH command transport out of the page.
let strings;
apply({
  effect: install => install(), slots: { inject() {} },
  locale: { register(_, { zh }) { strings = { ...zh, saved: '已暂存到本页', sent: '已生成预览', submitting: '生成预览中…' }; } },
});
const t = key => strings[key] ?? key;
const style = document.createElement('style');
style.textContent = css;
document.head.append(style);

// Only the view uses blob URLs. The original HTTPS data still passes through the normal fence parser.
const photo = (bytes, type = 'image/jpeg') => URL.createObjectURL(new Blob([bytes], { type }));
const lake = photo(westLake), before = photo(meadBefore), after = photo(meadAfter);
const cover = photo(earthrise), spacecraft = photo(orbit);
const steps = { lock: photo(lockLunch, 'image/png'), extend: photo(extendVisit, 'image/png'), review: photo(reviewTrip, 'image/png') };
const camera = { front: photo(frontView), grip: photo(gripView), top: photo(topView), back: photo(backView), tilt: photo(tiltView) };
const activity = {
  build: { id: 'build', seq: 1, name: '构建客户端', status: 'success', detail: '已生成浏览器端组件。' },
  images: { id: 'images', seq: 2, name: '读取原型图片', status: 'success', detail: '已读取展示与交互两组截图。' },
};
const projected = {};
for (const item of samples) for (const mode of views) {
  if (!item[mode]) continue;
  const card = structuredClone(item[mode].card);
  if (card.kind === 'Article') { card.cover.url = cover; card.sections.find(section => section.id === 'roll').image.url = spacecraft; }
  if (card.kind === 'IllustratedSteps') for (const step of card.steps) step.image.url = steps[step.id];
  if (card.kind === 'AnnotatedImage') card.image.url = lake;
  if (card.kind === 'Gallery') for (const image of card.images) image.url = camera[image.id];
  if (card.kind === 'Media') card.items[0].image = lake;
  if (card.kind === 'ImageCompare') { card.beforeImage.url = before; card.afterImage.url = after; }
  projected[card.id] = { card, firstRevision: card.revision };
}
const projections = { delthinGenCard: projected, delthinGenCardActivity: activity };
const projection = name => projections[name];

function Copy({ text, target, label }) {
  const [result, setResult] = useState('');
  useEffect(() => {
    if (!result) return;
    const timer = setTimeout(() => setResult(''), 2200);
    return () => clearTimeout(timer);
  }, [result]);
  async function copy() {
    try { await navigator.clipboard.writeText(text); setResult('已复制'); }
    catch {
      const range = document.createRange();
      range.selectNodeContents(target.current);
      getSelection().removeAllRanges(); getSelection().addRange(range);
      setResult('请手动复制');
    }
  }
  return <button className="link" onClick={copy} aria-live="polite">{result === '已复制' ? <IconCheck /> : <IconCopy />}{result || label}</button>;
}

function Message({ text, preview = false }) {
  const content = useRef(null);
  const box = useRef(null);
  useEffect(() => {
    if (preview) box.current.scrollIntoView({ block: 'nearest' });
  }, [preview, text]);
  return <section className={preview ? 'message preview' : 'message'} ref={box}>
    <div><h2>{preview ? '上次提交的消息预览' : '示例提问'}</h2>
      <Copy key={text} text={text} target={content} label={preview ? '复制消息' : '复制提问'} />
    </div>
    <p ref={content} aria-live={preview ? 'polite' : 'off'}>{text}</p>
  </section>;
}

function GalleryTrial({ card, code }) {
  const input = useRef(null);
  const [photos, setPhotos] = useState([]);
  const [error, setError] = useState('');
  useEffect(() => () => { for (const image of photos) URL.revokeObjectURL(image.url); }, [photos]);
  function select(event) {
    const files = [...event.target.files];
    event.target.value = '';
    if (files.length < 2 || files.length > 30 || files.some(file => !['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(file.type))) {
      setError('请选择 2–30 张 JPG、PNG、WebP 或 GIF 图片。');
      return;
    }
    setError('');
    setPhotos(files.map((file, i) => ({ id: String(i), url: URL.createObjectURL(file), alt: file.name })));
  }
  const preview = { ...card, title: '我的画册', credit: undefined, creditUrl: undefined, images: photos };
  const local = name => name === 'delthinGenCard' ? { [card.id]: { card: preview, firstRevision: card.revision } } : undefined;
  return <>
    <Fence key={photos[0]?.url} code={code} sessionId="trial" streaming={false} useProjection={photos.length ? local : projection} t={t} />
    <input type="file" ref={input} multiple hidden accept="image/jpeg,image/png,image/webp,image/gif" onChange={select} />
    <div className="local-photos"><button className="link" onClick={() => input.current.click()}>选择本机图片</button>
      <span>选 2–30 张，仅在此页预览。</span></div>
    {error && <p role="alert">{error}</p>}
  </>;
}

function LiveCard({ sample, mode }) {
  const { card, prompt } = sample[mode];
  const record = useRef(emptyRecord());
  const [preview, setPreview] = useState(null);
  // One page-local draft per mounted card. Remounting a single example discards only its draft.
  async function act({ action, input, requestId }) {
    if (action === 'read') return record.current;
    const next = { ...record.current, input, version: record.current.version + 1, cardRevision: card.revision };
    if (action === 'submit') {
      const errors = validateInput(card, input);
      if (Object.keys(errors).length) return { ...record.current, errors };
      const definition = getDefinition(card.kind);
      const text = formatSubmissionText(definition.submissionCard?.(card, activity) ?? card, input, {
        requestId, ...definition.readData?.(card, input, activity),
      });
      next.request = { id: requestId, revision: card.revision, input, status: 'accepted' };
      setPreview({ requestId, text });
    }
    record.current = next;
    return next;
  }
  const code = commandsFor(card).map(command => JSON.stringify(command)).join('\n');
  return <>
    {card.kind === 'Gallery' ? <GalleryTrial card={card} code={code} /> :
      <Fence code={code} sessionId="trial" streaming={false} useProjection={projection} t={t} act={act} />}
    {preview && <Message key={preview.requestId} text={preview.text} preview />}
    <Message text={prompt} />
  </>;
}

function Reset({ onClick }) {
  return <button className="quiet reset" onClick={onClick} title="还原当前示例">
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 10a9 9 0 1 1 2 8M3 4v6h6" /></svg>重置
  </button>;
}

function Credits({ kind }) {
  return <>
    {!kind && <p className="credit">富士 X100V 照片：<a href="https://commons.wikimedia.org/wiki/Category:Fujifilm_X100V" target="_blank" rel="noreferrer">昼落ち</a>，缩略图按容器裁切，采用 <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noreferrer">CC BY-SA 4.0</a> 许可。</p>}
    {!kind && <p className="credit">《地出》摄影：比尔·安德斯 / NASA。飞船姿态复原图来自 <a href="https://svs.gsfc.nasa.gov/4129/" target="_blank" rel="noreferrer">NASA Scientific Visualization Studio</a>。</p>}
    {(!kind || ['Media','Sources'].includes(kind)) && <p className="credit">西湖照片：Daniel Vorndran / DXR，<a href="https://commons.wikimedia.org/wiki/File:Leifeng_Pagoda_and_West_Lake,_Hangzhou_120529_2.jpg" target="_blank" rel="noreferrer">原图</a>按容器裁切，采用 <a href="https://creativecommons.org/licenses/by-sa/3.0/" target="_blank" rel="noreferrer">CC BY-SA 3.0</a> 许可。</p>}
    {(!kind || ['ImageCompare','Evidence'].includes(kind)) && <p className="credit">资料：<a href="https://science.nasa.gov/earth/earth-observatory/lake-mead-keeps-dropping-150111/" target="_blank" rel="noreferrer">NASA Earth Observatory</a>，由 Lauren Dauphin 使用 USGS Landsat 数据制图。</p>}
  </>;
}

function Practice({ sample, mode }) {
  const [reset, setReset] = useState(0);
  const pair = mode === 'both';
  const current = sample[pair ? 'interactive' : mode];
  return <div className={pair ? 'practice paired' : 'practice'}>
    <div className="toolbar">
      <h1>{pair ? sample.label : current.title}</h1>
      {sample.display && sample.interactive && <nav className="segment" aria-label="卡片用途">
        {Object.entries(modes).map(([id, title]) => <a key={id} href={`#${sample.kind}/${id}`} aria-current={mode === id ? 'page' : undefined}>{title}</a>)}
      </nav>}
      {(sample.interactive || ['AnnotatedImage', 'Gallery'].includes(sample.kind)) && <Reset onClick={() => setReset(reset + 1)} />}
    </div>
    <p className="tip">{current.tip}</p>
    <div className="panes" key={reset}>
      {/* Keep the active editing surface mounted when the reading view is shown. */}
      {views.map(view => sample[view] && <section key={view} hidden={!pair && view !== mode} aria-label={modes[view]}>
        {pair && <h2>{modes[view]} · {sample[view].title}</h2>}
        <LiveCard sample={sample} mode={view} />
      </section>)}
    </div>
    {sample.kind === 'IllustratedSteps' && <a className="link follow" href="#Plan/interactive">打开行程计划试一试<IconChevronRight /></a>}
    <Credits kind={sample.kind} />
  </div>;
}

function Picker({ active }) {
  const [search, setSearch] = useState('');
  const query = search.trim().toLowerCase();
  const results = groups.map(({ group, items }) => ({ group, items: items.filter(item =>
    [group, item.label, item.kind, item.interactive?.title, item.display?.title, item.interactive?.card.title, item.display?.card.title]
      .some(value => value?.toLowerCase().includes(query))) }));
  return <>
    <aside className="library" aria-label="全部示例">
      <label className="search"><IconSearch size={17} /><input type="search" aria-label="搜索示例" placeholder="搜索示例" value={search} onChange={event => setSearch(event.target.value)} /></label>
      <nav aria-label="按场景选择">
        {results.map(({ group, items }) => items.length > 0 && <section key={group}>
          <h2>{group}</h2>
          {items.map(item => <a key={item.kind} href={`#${item.kind}`} aria-current={active === item ? 'page' : undefined}>
            {item.label}{active === item && <IconChevronRight />}
          </a>)}
        </section>)}
        {!results.some(({ items }) => items.length) && <p role="status">未找到示例。<button className="link" onClick={() => setSearch('')}>清除搜索</button></p>}
      </nav>
    </aside>
    <label className="mobile-picker">选择示例
      <select value={active.kind} onChange={e => { location.hash = e.target.value; }}>
        {groups.map(({ group, items }) => <optgroup key={group} label={group}>{items.map(item => <option key={item.kind} value={item.kind}>{item.label}</option>)}</optgroup>)}
      </select>
    </label>
  </>;
}

function Original({ item, initial, close }) {
  const dialog = useRef(null);
  const [view, setView] = useState(initial);
  const other = view === 'display' ? 'interactive' : 'display';
  const target = item[view];
  useEffect(() => { dialog.current.showModal(); }, []);
  return <dialog className="original" ref={dialog} onClose={close} aria-labelledby="caption" onClick={e => { if (e.target === dialog.current) close(); }}>
    <div className="original-head"><h2 id="caption">{target.title}</h2>
      {item[other] && <button className="link" onClick={() => setView(other)}>看{modes[other]}版</button>}
      <a className="link" href={`#${item.kind}/${view}`} onClick={close}>试用此例</a>
      <button className="quiet" onClick={close} aria-label="关闭"><IconClose size={20} /></button>
    </div>
    <Message key={view} text={target.prompt} />
    <div className="zoom" key={view + '-image'} tabIndex={0}><img src={target.image} alt={target.title} /></div>
  </dialog>;
}

function Gallery() {
  const [mode, setMode] = useState('display');
  const [filter, setFilter] = useState('');
  const [zoom, setZoom] = useState(null);
  const items = filter ? groups.find(item => item.group === filter).items : samples;
  const options = { display: '展示', interactive: '交互', both: '并排对照' };
  return <main className="gallery">
    <div className="toolbar">
      <nav className="segment" aria-label="筛选用途">{Object.entries(options).map(([key, label]) =>
        <button key={key} onClick={() => setMode(key)} aria-pressed={mode === key}>{label} <span>{items.filter(item => hasMode(item, key)).length}</span></button>)}</nav>
      <select aria-label="筛选场景" value={filter} onChange={e => setFilter(e.target.value)}>
        <option value="">全部场景</option>{groups.map(({ group }) => <option key={group}>{group}</option>)}
      </select>
    </div>
    <div className={mode === 'both' ? 'sheets compare' : 'sheets'}>
      {items.filter(item => hasMode(item, mode)).flatMap(item => (mode === 'both' ? views : [mode]).map(view => {
        const { title, image, width, height } = item[view];
        return <figure key={item.kind + view}>
          <figcaption>{mode === 'both' && <span>{modes[view]}</span>}{title}
            <a className="link" href={`#${item.kind}/${view}`}>试用此例<IconChevronRight /></a>
          </figcaption>
          <button aria-label={`放大${title}`} onClick={() => setZoom({ item, view })}><img loading="lazy" src={image} width={width} height={height} alt={title} /></button>
        </figure>;
      }))}
    </div>
    {!items.some(item => hasMode(item, mode)) && <p>这个场景没有对应的示例。<button className="link" onClick={() => setFilter('')}>查看全部场景</button></p>}
    <footer className="credits">
      <a href="https://github.com/Delthin/dsh-plugins/tree/main/packages/gen-card/design" target="_blank" rel="noreferrer">组件目录与设计规范</a>
      <Credits />
    </footer>
    {zoom && <Original item={zoom.item} initial={zoom.view} close={() => setZoom(null)} />}
  </main>;
}

function route(previous) {
  const [kind, requested] = location.hash.slice(1).split('/');
  if (kind === 'gallery' && previous) return { ...previous, gallery: true };
  const sample = samples.find(item => item.kind === kind) ?? previous?.sample ?? samples[0];
  const validMode = Object.hasOwn(modes, requested) && hasMode(sample, requested);
  const mode = validMode ? requested : preferred(sample);
  const opened = previous?.opened ?? [];
  return { sample, mode, gallery: kind === 'gallery', opened: opened.includes(sample) ? opened : [...opened, sample] };
}

function App() {
  const [{ sample, mode, gallery, opened }, navigate] = useState(() => route());
  useEffect(() => {
    const change = () => { navigate(route); window.scrollTo(0, 0); };
    addEventListener('hashchange', change);
    return () => removeEventListener('hashchange', change);
  }, []);
  return <>
    <header className="mast">
      <a className="brand" href={`#${samples[0].kind}`}><img src={logo} alt="" width="38" height="38" />GenCard</a>
      <nav aria-label="页面">
        <a href={`#${sample.kind}/${mode}`} aria-current={!gallery ? 'page' : undefined}>试用场</a>
        <a href="#gallery" aria-current={gallery ? 'page' : undefined}>原型画廊</a>
      </nav>
      <span className="privacy"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3"/></svg>提交仅在本页预览，刷新后清空。</span>
    </header>
    <div className="studio" hidden={gallery}>
      <Picker active={sample} />
      <main className="canvas">
        {opened.map(item => <div key={item.kind} hidden={item !== sample}>
          <Practice sample={item} mode={item === sample ? mode : preferred(item)} />
        </div>)}
      </main>
    </div>
    {gallery && <Gallery />}
  </>;
}

createRoot(document.querySelector('#app')).render(<App />);

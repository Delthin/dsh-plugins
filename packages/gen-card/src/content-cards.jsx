import React, { useEffect, useMemo, useRef, useState } from 'react';
import { diffRows } from '../cards/helpers.js';
import { downloadImage } from './download.js';
import { useImageUrl } from './image-source.jsx';
import css from './content-cards.css';
import {
  IconChevronDown,
  IconChevronRight,
  IconComment,
  IconCopy,
  IconDownload,
  IconExternalLink,
  IconFile,
  IconFolder,
  IconMinus,
  IconPlus,
} from './icons.jsx';

export const contentCss = css;

const tr = (t, key, vars) => {
  let text = t('content_' + key);
  for (const [name, value] of Object.entries(vars ?? {})) text = text.replaceAll(`{${name}}`, String(value));
  return text;
};
// The host openFile contract throws Error('fileUnavailable'); show its locale text.
// Any other failure keeps its real message verbatim.
const errorText = (t, failure) => {
  const message = failure?.message || String(failure);
  return message === 'fileUnavailable' ? t('fileUnavailable') : message;
};
const toggleId = (list, id) => list.includes(id) ? list.filter(value => value !== id) : [...list, id];
const metaLine = source => [source.author, source.year, source.locator].filter(value => value !== undefined && value !== '').join(' · ');

function FileActions({ node, t, openFile }) {
  const [state, setState] = useState('');
  if (!node?.path && !node?.url) return null;
  const copy = async () => {
    try { await navigator.clipboard.writeText(node.path); setState('copied'); }
    catch { setState('copyFailed'); }
  };
  const open = async () => {
    setState('');
    try { await openFile(node.path); }
    catch (failure) { setState(tr(t, 'openFailed', { error: errorText(t, failure) })); }
  };
  return <div className="gcc-actions">
    {node.path && openFile && <button type="button" className="gc-primary" onClick={open}>{tr(t, 'openFile')}</button>}
    {node.path && <button type="button" onClick={copy}><IconCopy size={14} />{tr(t, 'copyPath')}</button>}
    {node.url && <a className="gcc-link" href={node.url} target="_blank" rel="noopener noreferrer">{tr(t, 'viewSource')}<IconExternalLink /></a>}
    {state && <span role={state === 'copied' ? 'status' : 'alert'} className={state === 'copied' ? 'gc-notice' : 'gc-error'}>{state === 'copied' ? tr(t, 'copied') : state === 'copyFailed' ? tr(t, 'copyFailed') : state}</span>}
  </div>;
}

function NodeDetails({ node, t, openFile }) {
  if (!node) return <p className="gc-secondary gcc-details-empty">{tr(t, 'selectNode')}</p>;
  return <div className="gcc-details">
    <strong>{node.title}</strong>
    {node.attributes && <dl className="gcc-attrs">{Object.entries(node.attributes).map(([key, value]) => <React.Fragment key={key}><dt>{key}</dt><dd>{value}</dd></React.Fragment>)}</dl>}
    {node.path && <code className="gcc-path">{node.path}</code>}
    {node.description && <p className="gcc-description">{node.description}</p>}
    <FileActions node={node} t={t} openFile={openFile} />
  </div>;
}

function SourceBlock({ source, t }) {
  return <div className="gcc-source">
    <div className="gcc-row">
      <strong>{source.title}</strong>
      <a className="gcc-link" href={source.url} target="_blank" rel="noopener noreferrer">{tr(t, 'viewSource')}<IconExternalLink /></a>
    </div>
    {metaLine(source) && <span className="gc-secondary">{metaLine(source)}</span>}
    <blockquote className="gcc-quote">{source.quote}</blockquote>
    {source.relevance && <p className="gc-secondary">{tr(t, 'relevance')}: {source.relevance}</p>}
  </div>;
}

function Evidence({ card, input, change, t }) {
  const [open, setOpen] = useState({});
  const sources = new Map(card.sources.map(source => [source.id, source]));
  return <div className="gcc-evidence">{card.claims.map(claim => <div key={claim.id} className="gcc-claim" data-selected={input.selected.includes(claim.id)}>
    <div className="gcc-row">
      {change ? <label className="gcc-check"><input type="checkbox" checked={input.selected.includes(claim.id)} onChange={() => change({ ...input, selected: toggleId(input.selected, claim.id) })} /><strong>{claim.title}</strong></label> : <strong>{claim.title}</strong>}
      {change && <button type="button" className="gc-text-button" aria-expanded={!!open[claim.id]} onClick={() => setOpen({ ...open, [claim.id]: !open[claim.id] })}>{tr(t, open[claim.id] ? 'collapseEvidence' : 'expandEvidence')}</button>}
    </div>
    {claim.attributes && <div className="gcc-claim-attrs">{Object.entries(claim.attributes).map(([key, value]) => <span key={key}>{key}<span className="gcc-claim-attr-val">{value}</span></span>)}</div>}
    {(!change || open[claim.id]) && <div className="gcc-claim-body">
      {claim.detail && <p className="gcc-description">{claim.detail}</p>}
      {claim.sourceIds.map(id => sources.get(id)).filter(Boolean).map(source => <SourceBlock key={source.id} source={source} t={t} />)}
    </div>}
  </div>)}</div>;
}

function Sources({ card, input, change, t }) {
  const [open, setOpen] = useState({});
  if (!change) return <div className="gcc-sources">{card.sources.map(source => <SourceBlock key={source.id} source={source} t={t} />)}</div>;
  return <div className="gcc-sources">
    <div className="gcc-sources-list">{card.sources.map(source => <div key={source.id} className="gcc-source-row" data-selected={input.selected.includes(source.id)} data-dim={!input.selected.includes(source.id)}>
      <div className="gcc-row">
        <label className="gcc-check">
          <input type="checkbox" checked={input.selected.includes(source.id)} onChange={() => change({ ...input, selected: toggleId(input.selected, source.id) })} />
          <span>
            <strong>{source.title}</strong>
            {(metaLine(source) || source.relevance) && <span className="gc-secondary">{[metaLine(source), source.relevance].filter(Boolean).join(' · ')}</span>}
          </span>
        </label>
        <button type="button" className="gc-text-button" aria-expanded={!!open[source.id]} onClick={() => setOpen({ ...open, [source.id]: !open[source.id] })}>{tr(t, open[source.id] ? 'collapseQuote' : 'expandQuote')}</button>
      </div>
      {open[source.id] && <div className="gcc-quote-body">
        <blockquote className="gcc-quote">{source.quote}</blockquote>
        <a className="gcc-link" href={source.url} target="_blank" rel="noopener noreferrer">{tr(t, 'viewSource')}<IconExternalLink /></a>
      </div>}
    </div>)}</div>
  </div>;
}

const CONTEXT = 2;
function visibleRows(rows, full) {
  if (full) return rows.map((row, index) => ({ row, index, gap: false }));
  const keep = new Set();
  rows.forEach((row, index) => {
    if (row.kind === 'same') return;
    for (let i = Math.max(0, index - CONTEXT); i <= Math.min(rows.length - 1, index + CONTEXT); i++) keep.add(i);
  });
  const out = [];
  let previous = -1;
  for (const index of [...keep].sort((a, b) => a - b)) {
    if (index > previous + 1) out.push({ gap: true, index: `gap-${index}` });
    out.push({ row: rows[index], index, gap: false });
    previous = index;
  }
  if (previous >= 0 && previous < rows.length - 1) out.push({ gap: true, index: 'gap-end' });
  return out;
}
function splitPairs(entries) {
  const out = [];
  let removed = [], added = [];
  const flush = () => {
    const count = Math.max(removed.length, added.length);
    for (let i = 0; i < count; i++) out.push({ left: removed[i] ?? null, right: added[i] ?? null, key: `pair-${removed[i]?.index ?? added[i]?.index}-${i}` });
    removed = []; added = [];
  };
  for (const entry of entries) {
    if (entry.gap) { flush(); out.push(entry); continue; }
    if (entry.row.kind === 'removed') { if (added.length) flush(); removed.push(entry); }
    else if (entry.row.kind === 'added') added.push(entry);
    else { flush(); out.push({ left: entry, right: entry, key: `same-${entry.index}` }); }
  }
  flush();
  return out;
}

function Annotation({ annotation, all, update, t, rebinding, onRebind }) {
  const [reply, setReply] = useState('');
  const [error, setError] = useState('');
  const patch = changes => update(all.map(item => item.id === annotation.id ? { ...item, ...changes } : item));
  const send = () => {
    if (!reply.trim()) { setError(tr(t, 'replyEmpty')); return; }
    patch({ replies: [...annotation.replies, reply.trim()] }); setReply(''); setError('');
  };
  const stale = annotation.stale === true;
  return <div className="gcc-annotation" data-resolved={annotation.resolved} data-stale={stale}>
    <div className="gcc-row">
      <span className="gcc-annotation-meta">
        <IconComment size={13} />
        <span>{tr(t, annotation.side === 'before' ? 'beforeLine' : 'afterLine', { n: annotation.line })}{stale && ` · ${tr(t, 'staleAnchor')}`}{annotation.resolved && ` · ${tr(t, 'resolved')}`}</span>
      </span>
      <span className="gcc-annotation-actions">
        {stale
          ? <button type="button" className="gc-text-button" aria-pressed={!!rebinding} onClick={() => onRebind(rebinding ? null : annotation.id)}>{tr(t, rebinding ? 'cancelRebind' : 'rebind')}</button>
          : <button type="button" className="gc-text-button" onClick={() => patch({ resolved: !annotation.resolved })}>{tr(t, annotation.resolved ? 'reopen' : 'resolve')}</button>}
        <button type="button" className="gc-text-button" onClick={() => update(all.filter(item => item.id !== annotation.id))}>{tr(t, 'delete')}</button>
      </span>
    </div>
    {stale && <blockquote className="gcc-quote">{annotation.quote}</blockquote>}
    <p className="gcc-annotation-text">{annotation.text}</p>
    {annotation.replies.map((text, index) => <p key={index} className="gcc-reply">{text}</p>)}
    {!annotation.resolved && annotation.replies.length < 20 && <div className="gcc-reply-form">
      <input type="text" value={reply} maxLength={4000} placeholder={tr(t, 'replyPlaceholder')} aria-label={tr(t, 'reply')} onChange={event => { setReply(event.target.value); setError(''); }} onKeyDown={event => { if (event.key === 'Enter' && !event.nativeEvent?.isComposing && event.keyCode !== 229) { event.preventDefault(); send(); } }} />
      <button type="button" onClick={send}>{tr(t, 'reply')}</button>
    </div>}
    {error && <span role="alert" className="gc-error">{error}</span>}
  </div>;
}

function DiffCell({ row, side, input, change, t, plain, rebinding, onBind }) {
  const [draft, setDraft] = useState(null);
  const [error, setError] = useState('');
  const line = row?.[side];
  if (!row || line === null) return plain ? null : <td className="gcc-diff-cell gcc-empty" aria-hidden="true" />;
  const annotations = input.annotations ?? [];
  const canAdd = change && annotations.length < 100 && !rebinding;
  const add = () => {
    if (!draft?.trim()) { setError(tr(t, 'annotationEmpty')); return; }
    if (annotations.length >= 100) { setDraft(null); setError(''); return; }
    change({ ...input, annotations: [...annotations, { id: `${side}-${line}-user-${crypto.randomUUID().slice(0, 8)}`, side, line, quote: row.text, text: draft.trim(), resolved: false, replies: [] }] });
    setDraft(null); setError('');
  };
  const bindProps = rebinding ? {
    role: 'button', tabIndex: 0, 'aria-label': tr(t, 'rebindTarget', { n: line }),
    onClick: () => onBind(side, line, row.text),
    onKeyDown: event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); onBind(side, line, row.text); } },
  } : {};
  const sign = row.kind === 'added' ? '+' : row.kind === 'removed' ? '−' : ' ';
  const rowAnnotations = annotations.filter(annotation => {
    if (annotation.stale) return false;
    if (plain && row.kind === 'same') {
      return (annotation.side === 'before' && annotation.line === row.before) || (annotation.side === 'after' && annotation.line === row.after);
    }
    return annotation.side === side && annotation.line === line;
  });
  const cell = <>
    <div className="gcc-diff-line" data-kind={row.kind} data-rebind={!!rebinding} {...bindProps}>
      <span className="gcc-lineno" aria-label={tr(t, side === 'before' ? 'beforeLine' : 'afterLine', { n: line })}>{line}</span>
      <span className="gcc-diff-sign" aria-hidden="true">{sign}</span>
      <code className="gcc-code">{row.text || ' '}</code>
      {canAdd && draft === null && <button type="button" className="gcc-add-inline" aria-label={tr(t, 'addAnnotation')} title={tr(t, 'addAnnotation')} onClick={() => setDraft('')}><IconPlus size={13} /></button>}
    </div>
    {rowAnnotations.map(annotation => <Annotation key={annotation.id} annotation={annotation} all={annotations} update={next => change({ ...input, annotations: next })} t={t} />)}
    {draft !== null && <div className="gcc-add-form">
      <textarea autoFocus value={draft} maxLength={4000} rows={2} placeholder={tr(t, 'annotationPlaceholder')} aria-label={tr(t, 'addAnnotation')} onChange={event => { setDraft(event.target.value); setError(''); }} onKeyDown={event => { if (event.key === 'Escape') { setDraft(null); setError(''); } }} />
      <div className="gcc-actions">
        <button type="button" className="gc-primary" onClick={add}>{tr(t, 'addAnnotation')}</button>
        <button type="button" onClick={() => { setDraft(null); setError(''); }}>{tr(t, 'cancel')}</button>
      </div>
      {error && <span role="alert" className="gc-error">{error}</span>}
    </div>}
  </>;
  return plain ? <div className="gcc-diff-cell">{cell}</div> : <td className="gcc-diff-cell">{cell}</td>;
}

function Diff({ card, input, change, t, openFile }) {
  const [view, setView] = useState('split');
  const [full, setFull] = useState(false);
  const [fileError, setFileError] = useState('');
  const [rebinding, setRebinding] = useState(null);
  const rows = useMemo(() => diffRows(card.beforeText, card.afterText), [card.beforeText, card.afterText]);
  const changed = rows.some(row => row.kind !== 'same');
  const annotations = input.annotations ?? [];
  const stale = annotations.filter(annotation => annotation.stale);
  const collapsed = useMemo(() => visibleRows(rows, false), [rows]);
  const expandable = changed ? collapsed.some(entry => entry.gap) : rows.length > 0;
  const shown = full || !changed && (annotations.length > 0 || !!rebinding) ? visibleRows(rows, true) : collapsed;
  const updateAnnotations = next => change({ ...input, annotations: next });
  const bind = (side, line, quote) => {
    updateAnnotations(annotations.map(annotation => {
      if (annotation.id !== rebinding) return annotation;
      const { stale: dropped, ...rest } = annotation;
      return { ...rest, side, line, quote };
    }));
    setRebinding(null);
  };
  const open = async () => {
    setFileError('');
    try { await openFile(card.path); } catch (failure) { setFileError(tr(t, 'openFailed', { error: errorText(t, failure) })); }
  };
  return <div className="gcc-diff" onKeyDown={event => { if (event.key === 'Escape' && rebinding) { event.preventDefault(); setRebinding(null); } }}>
    <div className="gcc-toolbar">
      <div className="gcc-toolbar-group">
        {card.path && <span className="gcc-file-pill"><IconFile size={14} />{card.path}</span>}
        {expandable && <button type="button" className="gc-text-button" onClick={() => setFull(!full)}>{tr(t, full ? 'showChanges' : 'showFull')}</button>}
        {card.path && openFile && <button type="button" className="gc-text-button" onClick={open}>{tr(t, 'openFile')}</button>}
      </div>
      <div className="gcc-segment" role="group" aria-label={tr(t, 'diffLabel')}>
        <button type="button" aria-pressed={view === 'split'} onClick={() => setView('split')}>{tr(t, 'sideBySide')}</button>
        <button type="button" aria-pressed={view === 'unified'} onClick={() => setView('unified')}>{tr(t, 'unified')}</button>
      </div>
    </div>
    {fileError && <p role="alert" className="gc-error">{fileError}</p>}
    {stale.length > 0 && <div className="gcc-stale" role="group" aria-label={tr(t, 'staleTitle')}>
      <span className="gc-secondary gcc-stale-title">{tr(t, 'staleTitle')}</span>
      {stale.map(annotation => <Annotation key={annotation.id} annotation={annotation} all={annotations} update={updateAnnotations} t={t} rebinding={rebinding === annotation.id} onRebind={setRebinding} />)}
    </div>}
    {rebinding && <p className="gc-notice" role="status">{tr(t, 'rebindHint')} <button type="button" className="gc-text-button" onClick={() => setRebinding(null)}>{tr(t, 'cancel')}</button></p>}
    {!changed && <p className="gc-notice">{tr(t, 'noChanges')}</p>}
    {view === 'split'
      ? <div className="gcc-diff-scroll" tabIndex={0} role="region" aria-label={tr(t, 'diffLabel')}>
        <table className="gcc-diff-table">
          <thead><tr><th scope="col">{tr(t, 'before')}</th><th scope="col">{tr(t, 'after')}</th></tr></thead>
          <tbody>{splitPairs(shown).map(entry => entry.gap
            ? <tr key={entry.index} className="gcc-gap"><td colSpan={2}>⋯</td></tr>
            : <tr key={entry.key}><DiffCell row={entry.left?.row} side="before" input={input} change={change} t={t} rebinding={rebinding} onBind={bind} /><DiffCell row={entry.right?.row} side="after" input={input} change={change} t={t} rebinding={rebinding} onBind={bind} /></tr>)}
          </tbody>
        </table>
      </div>
      : <div className="gcc-diff-scroll" tabIndex={0} role="region" aria-label={tr(t, 'diffLabel')}>
        {shown.map(entry => entry.gap
          ? <div key={entry.index} className="gcc-gap">⋯</div>
          : <DiffCell key={entry.index} plain row={entry.row} side={entry.row.kind === 'removed' ? 'before' : 'after'} input={input} change={change} t={t} rebinding={rebinding} onBind={bind} />)}
      </div>}
  </div>;
}

const ZOOMS = [1, 1.5, 2, 3, 4];
function ImageCompare({ card, input, change, t }) {
  const uid = React.useId();
  const [mode, setMode] = useState('side');
  const [divider, setDivider] = useState(50);
  const [zoomIndex, setZoomIndex] = useState(0);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [failed, setFailed] = useState({});
  useEffect(() => { setFailed({}); setSaveError(''); }, [card.beforeImage.url, card.afterImage.url]);
  const panes = useRef({});
  const overlayPane = useRef(null);
  const viewPos = useRef({ x: 0, y: 0 });
  const syncing = useRef(false);
  const zoom = ZOOMS[zoomIndex];
  const selected = input.selected[0];
  const images = { before: card.beforeImage, after: card.afterImage };
  const urls = { before: useImageUrl(card.beforeImage.url), after: useImageUrl(card.afterImage.url) };
  const unavailable = side => !urls[side] || failed[side];
  const status = side => urls[side] === undefined ? <p role="status">{t('loading')}</p>
    : <p role="alert" className="gc-error">{images[side].alt} · {tr(t, urls[side] ? 'imageError' : 'attachmentError')}</p>;
  const maxScroll = element => ({ x: Math.max(0, element.scrollWidth - element.clientWidth), y: Math.max(0, element.scrollHeight - element.clientHeight) });
  const remember = element => {
    const max = maxScroll(element);
    viewPos.current = { x: max.x ? element.scrollLeft / max.x : 0, y: max.y ? element.scrollTop / max.y : 0 };
  };
  const restore = element => {
    if (!element) return;
    const max = maxScroll(element);
    syncing.current = true;
    element.scrollLeft = viewPos.current.x * max.x;
    element.scrollTop = viewPos.current.y * max.y;
    requestAnimationFrame(() => { syncing.current = false; });
  };
  const switchMode = next => {
    if (next === mode) return;
    const source = mode === 'side' ? panes.current.before : overlayPane.current;
    if (source) remember(source);
    setMode(next);
  };
  const attachPane = side => element => {
    panes.current[side] = element;
    if (element && mode === 'side') restore(element);
  };
  const attachOverlay = element => {
    overlayPane.current = element;
    if (element && mode === 'overlay') restore(element);
  };
  const sync = (from, to) => event => {
    if (syncing.current) return;
    remember(event.currentTarget);
    const target = panes.current[to];
    if (!target) return;
    const targetMax = maxScroll(target);
    syncing.current = true;
    target.scrollLeft = viewPos.current.x * targetMax.x;
    target.scrollTop = viewPos.current.y * targetMax.y;
    requestAnimationFrame(() => { syncing.current = false; });
  };
  const save = async () => {
    if (!urls[selected] || saving) return;
    setSaving(true); setSaveError('');
    try { await downloadImage(`${card.id}-${selected}`, urls[selected]); }
    catch { setSaveError(tr(t, 'downloadFailed')); }
    finally { setSaving(false); }
  };
  const pick = side => () => change({ ...input, selected: [side] });
  const pane = side => <div className="gcc-img-pane" ref={attachPane(side)} onScroll={sync(side, side === 'before' ? 'after' : 'before')}>
    <span className={`gcc-img-badge${side === 'after' ? ' gcc-img-badge-right' : ''}`} aria-hidden="true">{images[side].label}</span>
    {unavailable(side) ? status(side)
      : <img referrerPolicy="no-referrer" key={urls[side]} src={urls[side]} alt={images[side].alt} style={{ width: `${zoom * 100}%` }} onLoad={() => restore(panes.current[side])} onError={() => setFailed(current => ({ ...current, [side]: true }))} draggable={false} />}
  </div>;
  const imageLabel = side => change ? <label className="gcc-check"><input type="radio" name={`gcc-img-${uid}`} checked={selected === side} onChange={pick(side)} /><span>{images[side].label}</span></label> : images[side].label;
  const originalLink = side => urls[side] && <a className="gcc-link" href={urls[side]} target="_blank" rel="noopener noreferrer">{tr(t, 'viewOriginal')}<IconExternalLink /></a>;
  return <div className="gcc-imagecompare">
    {mode === 'side'
      ? <div className="gcc-img-grid">
        {['before', 'after'].map(side => <figure key={side} className="gcc-img-figure" data-selected={selected === side}>
          {pane(side)}
          <figcaption className="gcc-row">{imageLabel(side)}{originalLink(side)}</figcaption>
        </figure>)}
      </div>
      : <div className="gcc-overlay-wrap">
        {['before', 'after'].filter(unavailable).map(side => <React.Fragment key={side}>{status(side)}</React.Fragment>)}
        {!unavailable('before') && !unavailable('after') && <>
          <div className="gcc-overlay-scroll" ref={attachOverlay} onScroll={event => remember(event.currentTarget)}>
            <div className="gcc-overlay" style={{ width: `${zoom * 100}%` }}>
              <span className="gcc-img-badge" aria-hidden="true">{images.before.label}</span>
              <span className="gcc-img-badge gcc-img-badge-right" aria-hidden="true">{images.after.label}</span>
              <img referrerPolicy="no-referrer" key={`before:${urls.before}`} src={urls.before} alt={images.before.alt} onLoad={() => restore(overlayPane.current)} onError={() => setFailed(current => ({ ...current, before: true }))} draggable={false} />
              <img referrerPolicy="no-referrer" className="gcc-overlay-top" key={`after:${urls.after}`} src={urls.after} alt={images.after.alt} style={{ clipPath: `inset(0 0 0 ${divider}%)` }} onError={() => setFailed(current => ({ ...current, after: true }))} draggable={false} />
              <span className="gcc-divider" style={{ left: `${divider}%` }} aria-hidden="true" />
            </div>
          </div>
          <input type="range" min="0" max="100" step="1" value={divider} style={{ '--gc-range-pct': `${divider}%` }} aria-label={tr(t, 'divider')} onChange={event => setDivider(Number(event.target.value))} />
        </>}
        <div className="gcc-row gcc-overlay-labels">
          {['before', 'after'].map(side => <span key={side} className="gcc-overlay-label" data-selected={selected === side}>{imageLabel(side)}{originalLink(side)}</span>)}
        </div>
      </div>}
    <div className="gcc-toolbar" style={{ marginTop: 12, marginBottom: 0 }}>
      <div className="gcc-toolbar-group">
        <span className="gcc-zoom">
          <button type="button" disabled={zoomIndex === 0} aria-label={tr(t, 'zoomOut')} onClick={() => setZoomIndex(zoomIndex - 1)}><IconMinus size={14} /></button>
          <span className="gcc-zoom-value">{Math.round(zoom * 100)}%</span>
          <button type="button" disabled={zoomIndex === ZOOMS.length - 1} aria-label={tr(t, 'zoomIn')} onClick={() => setZoomIndex(zoomIndex + 1)}><IconPlus size={14} /></button>
          {zoomIndex > 0 && <button type="button" className="gc-text-button" onClick={() => setZoomIndex(0)}>{tr(t, 'resetZoom')}</button>}
        </span>
        <div className="gcc-segment" role="group" aria-label={tr(t, 'imageCompareLabel')}>
          <button type="button" aria-pressed={mode === 'side'} onClick={() => switchMode('side')}>{tr(t, 'sideBySide')}</button>
          <button type="button" aria-pressed={mode === 'overlay'} onClick={() => switchMode('overlay')}>{tr(t, 'splitView')}</button>
        </div>
      </div>
      {change && <div className="gcc-toolbar-group">
        <button type="button" disabled={!urls[selected] || saving} onClick={save}><IconDownload size={14} />{saving ? tr(t, 'savingImage') : tr(t, 'saveImage')}</button>
      </div>}
    </div>
    {saveError && <p role="alert" className="gc-error">{saveError} {selected && originalLink(selected)}</p>}
  </div>;
}

const NODE_W = 184, NODE_H = 44, GAP_X = 32, GAP_Y = 44, PAD = 16;
const clip = (text, max) => text.length > max ? text.slice(0, max - 1) + '…' : text;
function graphLayout(nodes, edges, nodeWidth) {
  const depth = new Map(nodes.map(node => [node.id, 0]));
  for (let pass = 0; pass < nodes.length; pass++) {
    let changed = false;
    for (const edge of edges) {
      const next = Math.min(depth.get(edge.from) + 1, nodes.length - 1);
      if (depth.get(edge.to) < next) { depth.set(edge.to, next); changed = true; }
    }
    if (!changed) break;
  }
  const positions = new Map();
  const rowsByLevel = new Map();
  for (const node of nodes) {
    const level = depth.get(node.id);
    if (!rowsByLevel.has(level)) rowsByLevel.set(level, []);
    rowsByLevel.get(level).push(node);
  }
  const levels = [...rowsByLevel.keys()].sort((a, b) => a - b);
  const maxCols = Math.max(...[...rowsByLevel.values()].map(list => list.length));
  if (levels.length > 12 || maxCols > 12) {
    const cols = Math.ceil(Math.sqrt(nodes.length));
    nodes.forEach((node, index) => positions.set(node.id, { x: PAD + (index % cols) * (nodeWidth + GAP_X), y: PAD + Math.floor(index / cols) * (NODE_H + GAP_Y) }));
    const rows = Math.ceil(nodes.length / cols);
    return finishLayout(positions, edges, nodeWidth, PAD * 2 + cols * nodeWidth + (cols - 1) * GAP_X, PAD * 2 + rows * NODE_H + (rows - 1) * GAP_Y);
  }
  const width = PAD * 2 + maxCols * nodeWidth + (maxCols - 1) * GAP_X;
  const height = PAD * 2 + levels.length * NODE_H + (levels.length - 1) * GAP_Y;
  levels.forEach((level, row) => {
    const list = rowsByLevel.get(level);
    const offset = (maxCols - list.length) * (nodeWidth + GAP_X) / 2;
    list.forEach((node, col) => positions.set(node.id, { x: PAD + offset + col * (nodeWidth + GAP_X), y: PAD + row * (NODE_H + GAP_Y) }));
  });
  return finishLayout(positions, edges, nodeWidth, width, height);
}
function finishLayout(positions, edges, nodeWidth, width, height) {
  let maxX = width;
  const lines = edges.map(edge => {
    const from = positions.get(edge.from), to = positions.get(edge.to);
    const vertical = to.y !== from.y;
    if (vertical) {
      const downward = to.y > from.y;
      const skipsLevel = Math.abs(to.y - from.y) > NODE_H + GAP_Y + 1 && from.x === to.x;
      if (skipsLevel) {
        const x1 = from.x + nodeWidth, y1 = from.y + NODE_H / 2;
        const x2 = to.x + nodeWidth, y2 = to.y + NODE_H / 2;
        const bulge = x1 + 36;
        maxX = Math.max(maxX, bulge + PAD + (edge.label ? 56 : 8));
        return {
          d: `M ${x1} ${y1} C ${bulge} ${y1}, ${bulge} ${y2}, ${x2} ${y2}`,
          lx: bulge + 6, ly: (y1 + y2) / 2,
          vertical: true,
          label: edge.label ? clip(edge.label, 10) : '',
        };
      }
      const x1 = from.x + nodeWidth / 2, y1 = downward ? from.y + NODE_H : from.y;
      const x2 = to.x + nodeWidth / 2, y2 = downward ? to.y : to.y + NODE_H;
      return {
        d: `M ${x1} ${y1} L ${x2} ${y2}`,
        lx: (x1 + x2) / 2 + 10, ly: (y1 + y2) / 2,
        vertical: true,
        label: edge.label ? clip(edge.label, 10) : '',
      };
    }
    const forward = to.x >= from.x;
    const x1 = forward ? from.x + nodeWidth : from.x, y1 = from.y + NODE_H / 2;
    const x2 = forward ? to.x : to.x + nodeWidth, y2 = to.y + NODE_H / 2;
    return {
      d: `M ${x1} ${y1} L ${x2} ${y2}`,
      lx: (x1 + x2) / 2, ly: (y1 + y2) / 2 - 6,
      vertical: false,
      label: edge.label ? clip(edge.label, 10) : '',
    };
  });
  for (const line of lines) {
    if (line.label) maxX = Math.max(maxX, line.lx + line.label.length * 13 * (line.vertical ? 1 : 0.5) + PAD);
  }
  return { positions, lines, width: maxX, height };
}

function Graph({ card, input, change, t, openFile }) {
  const uid = React.useId();
  const nodeRefs = useRef(new Map());
  const viewport = useRef(null);
  const [nodeWidth, setNodeWidth] = useState(NODE_W);
  useEffect(() => {
    if (!viewport.current) return;
    const observer = new ResizeObserver(([entry]) => {
      const available = entry.contentRect.width - 2 * PAD - GAP_X;
      setNodeWidth(Math.min(NODE_W, Math.max(120, Math.floor(available / 2))));
    });
    observer.observe(viewport.current);
    return () => observer.disconnect();
  }, []);
  const layout = useMemo(() => graphLayout(card.nodes, card.edges, nodeWidth), [card.nodes, card.edges, nodeWidth]);
  const selected = card.nodes.find(node => node.id === input.selected[0]);
  const neighbors = selected ? card.edges.filter(edge => edge.from === selected.id || edge.to === selected.id) : [];
  const byId = new Map(card.nodes.map(node => [node.id, node]));
  const select = id => change({ ...input, selected: [id] });
  const move = (node, key) => {
    const position = layout.positions.get(node.id);
    const horizontal = key === 'ArrowRight' || key === 'ArrowLeft';
    const candidates = card.nodes.filter(other => other.id !== node.id).map(other => ({ other, p: layout.positions.get(other.id) }))
      .filter(({ p }) => key === 'ArrowRight' ? p.x > position.x : key === 'ArrowLeft' ? p.x < position.x : key === 'ArrowDown' ? p.y > position.y : p.y < position.y)
      .sort((a, b) => {
        const score = ({ p }) => horizontal ? Math.abs(p.x - position.x) + Math.abs(p.y - position.y) * 2 : Math.abs(p.y - position.y) + Math.abs(p.x - position.x) * 2;
        return score(a) - score(b);
      });
    if (!candidates[0]) return;
    const id = candidates[0].other.id;
    select(id);
    nodeRefs.current.get(id)?.focus();
  };
  return <div className="gcc-graph">
    <div className="gcc-graph-scroll" ref={viewport}>
      <svg width={layout.width} height={layout.height} style={{ width: layout.width, height: layout.height, maxWidth: 'none', margin: '0 auto' }} viewBox={`0 0 ${layout.width} ${layout.height}`} role="group" aria-label={tr(t, 'graphLabel')}>
        <defs><marker id={`gcc-arrow-${uid}`} viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse"><path d="M0,1 L7,4 L0,7 z" fill="var(--gc-text-secondary)" /></marker></defs>
        {layout.lines.map((line, index) => <g key={index}>
          {card.edges[index].label && <title>{card.edges[index].label}</title>}
          <path d={line.d} fill="none" stroke="var(--gc-border-strong)" strokeWidth="1.5" markerEnd={`url(#gcc-arrow-${uid})`} />
          {line.label && <text x={line.lx} y={line.ly} textAnchor={line.vertical ? 'start' : 'middle'} dominantBaseline={line.vertical ? 'central' : 'auto'} className="gcc-edge-label">{line.label}</text>}
        </g>)}
        {card.nodes.map(node => {
          const p = layout.positions.get(node.id);
          const isSelected = selected?.id === node.id;
          return <g key={node.id} ref={element => { element ? nodeRefs.current.set(node.id, element) : nodeRefs.current.delete(node.id); }}
            role="button" tabIndex={0} aria-pressed={isSelected} aria-label={node.title} className="gcc-node" data-selected={isSelected}
            onClick={() => select(node.id)}
            onKeyDown={event => {
              if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); select(node.id); }
              else if (event.key.startsWith('Arrow')) { event.preventDefault(); move(node, event.key); }
            }}>
            <title>{node.title}</title>
            <rect x={p.x} y={p.y} width={nodeWidth} height={NODE_H} rx="8" />
            <foreignObject x={p.x + 10} y={p.y + 4} width={nodeWidth - 20} height={NODE_H - 8} style={{ pointerEvents: 'none' }}>
              <div xmlns="http://www.w3.org/1999/xhtml" className="gcc-node-label"><span>{node.title}</span></div>
            </foreignObject>
          </g>;
        })}
      </svg>
    </div>
    <div className="gcc-details-col">
      <NodeDetails node={selected} t={t} openFile={openFile} />
      {card.mode !== 'display' && selected && neighbors.length > 0 && <div className="gcc-neighbors">
        <span className="gc-secondary">{tr(t, 'neighbors')}</span>
        <ul>{neighbors.map((edge, index) => {
          const other = byId.get(edge.from === selected.id ? edge.to : edge.from);
          return <li key={index}><button type="button" className="gc-text-button" onClick={() => select(other.id)}>{edge.from === selected.id ? '→' : '←'} {other.title}{edge.label ? ` (${edge.label})` : ''}</button></li>;
        })}</ul>
      </div>}
    </div>
  </div>;
}

function Tree({ card, input, change, t, openFile }) {
  const itemRefs = useRef(new Map());
  const children = useMemo(() => {
    const map = new Map();
    for (const node of card.nodes) {
      const key = node.parentId ?? '';
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(node);
    }
    return map;
  }, [card.nodes]);
  const [expanded, setExpanded] = useState(() => new Set(card.nodes.filter(node => node.parentId).map(node => node.parentId)));
  const selectedId = input.selected[0];
  const byId = new Map(card.nodes.map(node => [node.id, node]));
  const visible = [];
  const walk = (parentKey, depth) => {
    for (const node of children.get(parentKey) ?? []) {
      visible.push({ node, depth });
      if (expanded.has(node.id)) walk(node.id, depth + 1);
    }
  };
  walk('', 0);
  const focusId = visible.some(entry => entry.node.id === selectedId) ? selectedId : visible[0]?.node.id;
  const select = id => change({ ...input, selected: [id] });
  const toggle = (id, value) => setExpanded(previous => { const next = new Set(previous); value ? next.add(id) : next.delete(id); return next; });
  const go = id => {
    select(id);
    requestAnimationFrame(() => itemRefs.current.get(id)?.focus());
  };
  return <div className="gcc-tree">
    <ul role="tree" aria-label={tr(t, 'treeLabel')} className="gcc-tree-list">
      {visible.map((entry, index) => {
        const hasChildren = (children.get(entry.node.id) ?? []).length > 0;
        const isOpen = expanded.has(entry.node.id);
        const isSelected = entry.node.id === selectedId;
        return <li key={entry.node.id} ref={element => { element ? itemRefs.current.set(entry.node.id, element) : itemRefs.current.delete(entry.node.id); }}
          role="treeitem" aria-level={entry.depth + 1} aria-selected={isSelected} aria-expanded={hasChildren ? isOpen : undefined}
          tabIndex={entry.node.id === focusId ? 0 : -1}
          className="gcc-tree-row" data-selected={isSelected} style={{ paddingInlineStart: `${entry.depth * 18 + 6}px` }}
          onClick={() => select(entry.node.id)}
          onKeyDown={event => {
            if (event.key === 'ArrowDown' && visible[index + 1]) { event.preventDefault(); go(visible[index + 1].node.id); }
            else if (event.key === 'ArrowUp' && visible[index - 1]) { event.preventDefault(); go(visible[index - 1].node.id); }
            else if (event.key === 'ArrowRight') { event.preventDefault(); if (hasChildren && !isOpen) toggle(entry.node.id, true); else if (hasChildren && visible[index + 1]) go(visible[index + 1].node.id); }
            else if (event.key === 'ArrowLeft') { event.preventDefault(); if (hasChildren && isOpen) toggle(entry.node.id, false); else if (entry.node.parentId) go(entry.node.parentId); }
            else if (event.key === 'Home' && visible[0]) { event.preventDefault(); go(visible[0].node.id); }
            else if (event.key === 'End' && visible.length) { event.preventDefault(); go(visible[visible.length - 1].node.id); }
            else if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); select(entry.node.id); }
          }}>
          {hasChildren
            ? <button type="button" className="gc-icon gcc-twisty" tabIndex={-1} aria-label={`${t(isOpen ? 'collapse' : 'expand')} ${entry.node.title}`} onClick={event => { event.stopPropagation(); toggle(entry.node.id, !isOpen); }}>
              {isOpen ? <IconChevronDown size={14} /> : <IconChevronRight size={14} />}
            </button>
            : <span className="gcc-twisty-space" aria-hidden="true" />}
          {hasChildren ? <IconFolder size={15} className="gcc-tree-icon" /> : <IconFile size={15} className="gcc-tree-icon" />}
          <span className="gcc-tree-title">{entry.node.title}</span>
        </li>;
      })}
    </ul>
    <div className="gcc-details-col"><NodeDetails node={byId.get(selectedId)} t={t} openFile={openFile} /></div>
  </div>;
}

export function ContentCard({ card, input, change, t, activity, openFile }) {
  if (!card) return null;
  switch (card.kind) {
    case 'Evidence': return <Evidence card={card} input={input} change={change} t={t} />;
    case 'Sources': return <Sources card={card} input={input} change={change} t={t} />;
    case 'Diff': return <Diff card={card} input={input} change={change} t={t} openFile={openFile} />;
    case 'ImageCompare': return <ImageCompare card={card} input={input} change={change} t={t} />;
    case 'Graph': return <Graph card={card} input={input} change={change} t={t} openFile={openFile} />;
    case 'Tree': return <Tree card={card} input={input} change={change} t={t} openFile={openFile} />;
    default: return null;
  }
}

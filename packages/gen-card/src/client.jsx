import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import Box from '@ant-design/x-card/es/A2UI/Box';
import Card from '@ant-design/x-card/es/A2UI/Card';
import { registerCatalog } from '@ant-design/x-card/es/A2UI/catalog';
import { CATALOG, KINDS, commandsFor, emptyRecord, mergeInput, parseFence, reflow, validateInput, isReadOnlyCard, usesActivity } from '../core.js';
import { clock, minutes } from '../cards/shared.js';
import zh from '../locale/zh.json';
import en from '../locale/en.json';
import css from './style.css';
import { PlanInput } from './plan-input.jsx';
import { SessionImages, Picture } from './image-source.jsx';
import { DataCard, dataCss, progressSummary, resultsSummary } from './data-cards.jsx';
import { ContentCard, contentCss } from './content-cards.jsx';
import { Comparison, DisplayCard, displayCss } from './display-cards.jsx';
import { dataLocales } from './data-locales.js';
import { contentLocales } from './content-locales.js';
import { effectiveTasks, checklistProgress } from '../cards/helpers.js';
import { sameInput, mergeDraft, resolveDraftConflict, conflictLabel, conflictValue } from './draft.js';
import {
  IconAlertCircle,
  IconArrowDown,
  IconArrowUp,
  IconCheck,
  IconCheckCircle,
  IconChevronDown,
  IconClose,
  IconGrip,
  IconHeart,
  IconPlus,
} from './icons.jsx';
export { sameInput, mergeDraft, resolveDraftConflict };

const Runtime = createContext(null);
const components = Object.fromEntries(KINDS.map(kind => [kind, CardBody]));
function invalidated(value, t) {
  const messages = [
    value.removed?.length ? t('removed') : '',
    value.removedFields?.length ? `${t('removedFields')} ${value.removedFields.join('、')}` : '',
    value.removedEntries?.length ? `${t('removedEntries')} ${value.removedEntries.join('、')}` : '',
    value.staleAnnotations?.length ? `${t('staleAnnotations')} ${value.staleAnnotations.map(anchor => { const [side, line] = anchor.split(':'); return t(side === 'before' ? 'content_beforeLine' : 'content_afterLine').replace('{n}', line); }).join('、')}` : '',
  ];
  for (const check of value.removedChecks ?? []) if (check.reason === 'expanded') messages.push(t('checkExpanded').replace('{title}', check.title));
  const removed = (value.removedChecks ?? []).filter(check => check.reason === 'removed').length;
  if (removed) messages.push(t('checksRemoved').replace('{count}', String(removed)));
  return messages.filter(Boolean).join(' ');
}

function Field({ field, input, change, errors, t }) {
  const uid = React.useId();
  const value = input.values[field.id];
  const update = value => change({ ...input, values: { ...input.values, [field.id]: value } });
  const props = { id: uid, name: field.id, required: field.required, 'aria-invalid': !!errors[field.id], 'aria-describedby': errors[field.id] ? uid + '-error' : undefined };
  if (field.type === 'checkbox') {
    return <div className="gc-field gc-field-check">
      <label htmlFor={uid}>
        <input {...props} type="checkbox" checked={value === true} onChange={event => update(event.target.checked)} />
        <span>{field.label}{field.required && <span className="gc-field-req" aria-hidden="true">*</span>}</span>
      </label>
      {errors[field.id] && <span id={uid + '-error'} className="gc-error">{t(errors[field.id])}</span>}
    </div>;
  }
  return <div className={`gc-field${field.type === 'textarea' ? ' gc-field-wide' : ''}`}>
    <label htmlFor={uid}>{field.label}{field.required && <span className="gc-field-req" aria-hidden="true">*</span>}</label>
    {field.type === 'textarea' ? <textarea {...props} value={value ?? ''} maxLength={4000} onChange={event => update(event.target.value)} />
      : field.type === 'select' ? <select {...props} value={value ?? ''} onChange={event => update(event.target.value)}><option value="">{t('choose')}</option>{field.options.map(option => <option key={option}>{option}</option>)}</select>
      : <input {...props} type={field.type} step={field.type === 'number' ? 'any' : undefined} value={value ?? ''} min={field.min} max={field.max} maxLength={4000} onChange={event => update(field.type === 'number' && event.target.value !== '' ? Number(event.target.value) : event.target.value)} />}
    {errors[field.id] && <span id={uid + '-error'} className="gc-error">{t(errors[field.id])}</span>}
  </div>;
}

function Choices({ card, input, change, t }) {
  const name = React.useId();
  const [expanded, setExpanded] = useState({});
  function select(item) {
    const selected = card.kind === 'Media' ? input.selected.includes(item.id) ? input.selected.filter(id => id !== item.id) : [...input.selected, item.id] : [item.id];
    change({ ...input, selected });
  }
  if (card.kind === 'Media') {
    return <div className="gc-media">{card.items.map(item => {
      const selected = input.selected.includes(item.id);
      const attrs = Object.values(item.attributes ?? {}).filter(Boolean);
      const checkId = `${name}-${item.id}`;
      return <article key={item.id} className="gc-media-card" data-selected={selected}>
        {item.image && <div className="gc-media-thumb">
          <Picture key={item.image} source={item.image} alt={item.imageAlt ?? item.title} t={t} />
          <label className="gc-media-toggle" htmlFor={checkId} aria-label={item.title}>
            <input id={checkId} type="checkbox" name={name} checked={selected} disabled={item.disabled} onChange={() => select(item)} />
            <IconHeart size={16} filled={selected} />
          </label>
        </div>}
        <div className="gc-media-body">
          <div className="gc-media-head">
            <strong>{item.title}</strong>
            {!item.image && <input id={checkId} type="checkbox" name={name} checked={selected} disabled={item.disabled} aria-label={item.title} onChange={() => select(item)} />}
          </div>
          {item.description && <p className="gc-media-desc">{item.description}</p>}
          {attrs.length > 0 && <div className="gc-media-tags">{attrs.map((value, i) => <span key={i} className="gc-media-tag">{value}</span>)}</div>}
          <div className="gc-media-foot">
            <label className="gc-media-select-label" htmlFor={checkId}>
              {selected && <IconCheck size={14} />}<span>{t(selected ? 'kept' : 'keep')}</span>
            </label>
          </div>
        </div>
      </article>;
    })}</div>;
  }
  return <div className="gc-choices">{card.items.map(item => {
    const selected = input.selected.includes(item.id);
    const open = !!expanded[item.id];
    return <div key={item.id} className="gc-choice" data-selected={selected}>
      <div className="gc-choice-row">
        <label>
          <input type="radio" name={name} checked={selected} disabled={item.disabled} onChange={() => select(item)} />
          <span className="gc-choice-text">
            <strong>{item.title}</strong>
            {item.attributes && <span className="gc-secondary">{Object.values(item.attributes).join(' · ')}</span>}
          </span>
        </label>
        {item.description && <button type="button" className="gc-icon" aria-label={`${t(open ? 'collapse' : 'expand')} ${item.title}`} aria-expanded={open} onClick={() => setExpanded({ ...expanded, [item.id]: !open })}>
          <span className="gc-chevron" data-open={open}><IconChevronDown size={16} /></span>
        </button>}
      </div>
      {item.description && open && <p className="gc-description">{item.description}</p>}
    </div>;
  })}</div>;
}

function Plan({ card, input, change, t }) {
  const [drag, setDrag] = useState(null);
  const entries = input.entries;
  const apply = (next, reordered = false) => {
    const changed = next.filter((entry, i) => entry !== entries[i]).map(entry => entry.id);
    change({ ...input, entries: next, edited: [...new Set([...input.edited, ...changed])],
      ...(reordered ? { planOrder: next.map(entry => entry.id) } : {}) });
  };
  const edit = (index, patch) => {
    const next = entries.slice();
    next[index] = { ...entries[index], ...patch };
    apply('start' in patch || 'duration' in patch ? reflow(next, index) : next);
  };
  const remove = id => {
    const keep = key => key !== id;
    change({ ...input, entries: entries.filter(entry => keep(entry.id)), edited: input.edited.filter(keep),
      ...(input.planOrder ? { planOrder: input.planOrder.filter(keep) } : {}) });
  };
  const move = (from, to) => {
    if (from === to) return;
    const first = Math.min(from, to);
    const group = entries.slice(first, Math.max(from, to) + 1);
    if (group.some(entry => entry.confirmed)) return;
    const [moved] = group.splice(from - first, 1);
    group.splice(to - first, 0, moved);
    group[0] = { ...group[0], start: entries[first].start };
    const next = entries.slice();
    next.splice(first, group.length, ...reflow(group));
    apply(next, true);
  };
  const begin = (event, from) => {
    if (!event.isPrimary || event.button !== 0 || event.currentTarget.closest('fieldset').disabled) return;
    const row = event.currentTarget.parentElement;
    const boxes = Array.from(row.parentElement.children, node => node.getBoundingClientRect());
    let first = from, last = from;
    while (first > 0 && !entries[first - 1].confirmed) first--;
    while (last < entries.length - 1 && !entries[last + 1].confirmed) last++;
    event.currentTarget.setPointerCapture(event.pointerId);
    setDrag({ from, to: from, first, last, boxes, y: event.clientY, offset: 0, pointer: event.pointerId });
  };
  const track = event => {
    if (drag?.pointer !== event.pointerId) return;
    const { from, first, last, boxes, y } = drag;
    const offset = Math.max(boxes[first].top - boxes[from].top, Math.min(event.clientY - y, boxes[last].bottom - boxes[from].bottom));
    const center = boxes[from].top + boxes[from].height / 2 + offset;
    let to = from;
    while (to < last && center > boxes[to].bottom) to++;
    while (to > first && center < boxes[to].top) to--;
    setDrag({ ...drag, to, offset });
  };
  const shift = index => {
    if (!drag) return;
    const { from, to, boxes } = drag;
    if (index === from) return { transform: `translateY(${drag.offset}px)` };
    if (index >= Math.min(from, to) && index <= Math.max(from, to)) {
      return { transform: `translateY(${Math.sign(from - to) * boxes[from].height}px)` };
    }
  };
  useEffect(() => {
    if (!drag) return;
    const cancel = event => { if (event.key === 'Escape') setDrag(null); };
    document.addEventListener('keydown', cancel);
    return () => document.removeEventListener('keydown', cancel);
  }, [drag?.pointer]);
  return <div className="gc-plan">{entries.map((entry, index) => {
    const up = index > 0 && !entry.confirmed && !entries[index - 1].confirmed;
    const down = index + 1 < entries.length && !entry.confirmed && !entries[index + 1].confirmed;
    return <div className="gc-plan-row" key={entry.id} data-confirmed={!!entry.confirmed} data-dragging={drag?.from === index} style={shift(index)}>
      {up || down ? <span className="gc-plan-grip" aria-hidden="true" title={t('reorder')}
        onPointerDown={event => begin(event, index)} onPointerMove={track}
        onLostPointerCapture={() => setDrag(null)} onPointerCancel={() => setDrag(null)}
        onPointerUp={event => { if (drag?.pointer === event.pointerId) { setDrag(null); move(drag.from, drag.to); } }}>
        <IconGrip size={16} />
      </span> : <span />}
      <PlanInput t={t} aria-label={`${t('start')} ${entry.title}`} type="time" value={entry.start} disabled={entry.confirmed} onValue={start => edit(index, { start })} />
      <PlanInput t={t} aria-label={`${t('activity')} ${index + 1}`} value={entry.title} maxLength={240} pattern=".*\S.*" disabled={entry.confirmed} onValue={title => edit(index, { title })} />
      <label className="gc-duration"><PlanInput t={t} aria-label={`${t('duration')} ${entry.title}`} type="number" min="1" max="1440" step="1" value={entry.duration} disabled={entry.confirmed} onValue={duration => edit(index, { duration })} /><span>{t('minutes')}</span></label>
      <div className="gc-plan-actions">
        {entry.id.startsWith('user-') && !card.entries.some(item => item.id === entry.id) && <button type="button" className="gc-icon" disabled={entry.confirmed} title={t('removeActivity')} aria-label={`${t('removeActivity')} ${entry.title}`} onClick={() => remove(entry.id)}><IconClose /></button>}
        <span className="gc-plan-move">
          <button type="button" className="gc-icon" disabled={!up} title={t('up')} aria-label={`${t('up')} ${entry.title}`} onClick={() => move(index, index - 1)}><IconArrowUp size={14} /></button>
          <button type="button" className="gc-icon" disabled={!down} title={t('down')} aria-label={`${t('down')} ${entry.title}`} onClick={() => move(index, index + 1)}><IconArrowDown size={14} /></button>
        </span>
        <label className="gc-toggle gc-plan-confirm"><input type="checkbox" checked={!!entry.confirmed} aria-label={`${t('confirmTime')} ${entry.title}`} onChange={event => edit(index, { confirmed: event.target.checked })} />{t(entry.confirmed ? 'confirmed' : 'confirmTime')}</label>
      </div>
    </div>;
  })}</div>;
}

function CardBody({ card, onAction }) {
  const runtime = useContext(Runtime);
  const [different, setDifferent] = useState(false);
  if (!card) return null;
  const { input, change, errors, pending, ready, retrying, streaming, t, notice, record, error, reload, saveState, activity, openFile, conflicts, resolveConflict } = runtime;
  const receipt = card.receipt?.requestId === record.request?.id ? card.receipt : null;
  const selected = card.items?.find(item => input.selected.includes(item.id));
  const progress = card.kind === 'Checklist' ? checklistProgress(effectiveTasks(card, input), input.checked ?? []) : null;
  const controlsDisabled = pending || !ready || retrying || conflicts.length > 0;
  const safeChange = next => { if (!controlsDisabled) change(next); };

  const submitted = record.request?.status === 'accepted' && record.request.revision === card.revision && sameInput(record.request.input, input);
  const duplicate = submitted && !usesActivity(card.kind);
  let status = '';
  if (streaming) status = t('streaming');
  else if (!pending && !retrying && ready) {
    if (saveState && saveState !== 'saved') status = t(saveState);
    else if (submitted) status = t('sent');
    else if (record.version && record.cardRevision === card.revision) status = t('saved');
  }
  const action = card.submitLabel ?? (['Comparison', 'Tradeoff'].includes(card.kind) && selected
    ? `${t('confirmChoice')} ${selected.title}` : t('submit'));
  let headingRight = null;
  if (progress) headingRight = <span className="gc-heading-count">{progress.completed} / {progress.total}</span>;
  else if (card.kind === 'Selection' || card.kind === 'Media') {
    const count = card.items?.length ?? 0;
    headingRight = <span className="gc-heading-count">{t(count === 1 ? 'itemCountOne' : 'itemCount').replace('{count}', String(count))}</span>;
  }
  else if (card.kind === 'Comparison') headingRight = <label className="gc-switch-label"><span>{t('differences')}</span><input type="checkbox" className="gc-switch" checked={different} onChange={event => setDifferent(event.target.checked)} /></label>;
  else if (card.kind === 'Plan') {
    const last = input.entries.at(-1);
    const start = last ? minutes(last.start) + last.duration : 540;
    const add = () => {
      const entry = { id: 'user-' + crypto.randomUUID(), title: t('newActivity'), start: clock(start), duration: Math.min(30, 1440 - start) };
      safeChange({ ...input, entries: [...input.entries, entry] });
    };
    headingRight = <button type="button" className="gc-text-button" disabled={controlsDisabled || input.entries.length >= 40 || start >= 1440} onClick={add}><IconPlus size={14} />{t('add')}</button>;
  }
  else if (card.kind === 'Progress') headingRight = <span className="gc-heading-count">{progressSummary(card, activity, t)}</span>;
  else if (card.kind === 'Results') headingRight = <span className="gc-heading-count">{resultsSummary(card, activity, t)}</span>;
  else if (card.kind === 'Sources') headingRight = <span className="gc-heading-count">{t('content_selectedCount').replace('{n}', String(input.selected.length))}</span>;

  return <section className="gc-card" data-gen-card={card.id} aria-label={card.title}>
    <header>
      <div className="gc-heading">
        <h3>{card.title}</h3>
        {headingRight && <div className="gc-heading-right">{headingRight}</div>}
      </div>
      {card.description && <p>{card.description}</p>}
    </header>
    <form noValidate onSubmit={event => { event.preventDefault(); if (retrying || (!duplicate && event.currentTarget.reportValidity())) onAction('submit', { input }); }}>
      <fieldset disabled={controlsDisabled}>
        {['Selection', 'Media'].includes(card.kind) && <Choices card={card} input={input} change={safeChange} t={t} />}
        {card.kind === 'Comparison' && <Comparison card={card} input={input} change={safeChange} t={t} different={different} />}
        {card.kind === 'Plan' && <Plan card={card} input={input} change={safeChange} t={t} />}
        <DataCard card={card} input={input} change={safeChange} t={t} activity={activity} openFile={openFile} />
        <ContentCard card={card} input={input} change={safeChange} t={t} activity={activity} openFile={openFile} />
        {card.kind === 'Confirmation' && <div className="gc-confirm">
          <div className="gc-confirm-box"><dl><dt>{t('target')}</dt><dd>{card.target}</dd><dt>{t('impact')}</dt><dd>{card.impact}</dd></dl></div>
          <label className="gc-confirm-check" data-checked={input.acknowledged}><input type="checkbox" checked={input.acknowledged} onChange={event => safeChange({ ...input, acknowledged: event.target.checked })} />{t('acknowledged')}</label>
        </div>}
        {!!card.fields?.length && <div className="gc-fields">{card.fields.map(field => <Field key={field.id} field={field} input={input} change={safeChange} errors={errors} t={t} />)}</div>}
      </fieldset>
      {Object.entries(errors).filter(([key]) => !card.fields?.some(field => field.id === key)).map(([key, value]) => <p role="alert" className="gc-error" key={key}>{t(value)}</p>)}
      {conflicts.length > 0 && <section className="gc-conflicts" aria-label={t('conflicts')}>
        <p role="alert">{t('conflicts')}</p>
        {conflicts.map(conflict => <div key={conflict.path.join('.')} className="gc-conflict">
          <strong>{conflictLabel(card, input, conflict.path, t)}</strong>
          <div className="gc-conflict-choices">{['local', 'remote'].map(choice => <div key={choice} className="gc-conflict-option">
            <span className="gc-secondary">{t(choice === 'local' ? 'localVersion' : 'remoteVersion')}</span>
            <pre>{conflictValue(conflict[choice], t)}</pre>
            <button type="button" disabled={pending} onClick={() => resolveConflict(conflict, choice)}>{t(choice === 'local' ? 'keepLocal' : 'useRemote')}</button>
          </div>)}</div>
        </div>)}
      </section>}
      {retrying && !sameInput(input, record.request?.input) && <details className="gc-pending-input"><summary>{t('pendingSnapshot')}</summary><pre>{JSON.stringify(record.request?.input, null, 2)}</pre></details>}
      {notice && <p role="status" className="gc-notice">{notice}</p>}
      {receipt && <p role={receipt.status === 'error' ? 'alert' : 'status'} className={receipt.status === 'error' ? 'gc-alert-banner' : 'gc-result'}>
        {receipt.status === 'error' ? <IconAlertCircle size={16} /> : <IconCheckCircle size={16} className="gc-result-icon" />}
        <span>{receipt.text}</span>
      </p>}
      {error && <p role="alert" className="gc-error">{t(error)} <button type="button" className="gc-text-button" onClick={reload}>{t('reload')}</button></p>}
      <footer>
        <span role="status">{status}</span>
        <button type="submit" className="gc-primary" disabled={pending || !ready || streaming || (!retrying && (duplicate || conflicts.length > 0))}>
          {pending ? t('submitting') : retrying ? t('retrySubmission') : action}
        </button>
      </footer>
    </form>
  </section>;
}

function Surface({ card, streaming, act, t, activity, openFile }) {
  const [record, setRecord] = useState(emptyRecord);
  const [input, setInput] = useState(() => mergeInput(card).input);
  const [ready, setReady] = useState(streaming);
  const [pending, setPending] = useState(false);
  const [errors, setErrors] = useState({});
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [saveState, setSaveState] = useState('');
  const [conflicts, setConflicts] = useState([]);
  const [commands, setCommands] = useState(() => commandsFor(card));
  const live = useRef({ card, input, base: input, record, dirty: false, conflicts: [] });
  const inFlight = useRef(null);
  const busy = useRef(false);
  const loading = useRef(false);
  const saveBlocked = useRef(false);
  const flush = useRef(() => {});
  const shownRevision = useRef(card.revision);
  const requestId = useRef(null);
  live.current.card = card;
  const commit = value => { live.current.record = value; setRecord(value); };
  const updateConflicts = next => { live.current.conflicts = next; setConflicts(next); };
  const change = next => {
    live.current.input = next;
    live.current.dirty = !sameInput(next, live.current.base);
    setInput(next); setErrors({}); setNotice(''); setSaveState(live.current.dirty ? 'unsaved' : 'saved');
  };
  const resolveConflict = (conflict, choice) => {
    const next = resolveDraftConflict(live.current.input, conflict, choice);
    const remaining = live.current.conflicts.filter(item => item !== conflict);
    updateConflicts(remaining);
    saveBlocked.current = remaining.length > 0;
    change(next);
  };
  const load = async () => {
    loading.current = true;
    setReady(false);
    try {
      if (inFlight.current) await inFlight.current;
      const value = await act({ action: 'read', cardId: card.id });
      const remote = mergeInput(live.current.card, value.input, streaming, value.cardRevision).input;
      const reconciled = mergeDraft(live.current.base, live.current.input, remote, live.current.card);
      const merged = mergeInput(live.current.card, reconciled.input, streaming);
      commit(value);
      live.current.base = remote;
      live.current.input = merged.input;
      live.current.dirty = !sameInput(merged.input, remote);
      setInput(merged.input);
      updateConflicts(reconciled.conflicts);
      saveBlocked.current = reconciled.conflicts.length > 0;
      requestId.current = value.request?.status === 'pending' ? value.request.id : null;
      setNotice(requestId.current ? t('pendingSubmission') : invalidated(value, t) || invalidated(merged, t));
      setReady(true); setError(''); setSaveState(live.current.dirty ? 'unsaved' : 'saved');
    } catch (failure) { saveBlocked.current = true; setError(failure.message); }
    finally { loading.current = false; }
  };
  useEffect(() => { if (!streaming) void load(); }, [card.id, streaming]);
  useEffect(() => {
    setCommands(previous => [...previous, ...commandsFor(card)]);
    const merged = mergeInput(card, live.current.input, streaming, shownRevision.current);
    live.current.base = mergeInput(card, live.current.base, streaming, shownRevision.current).input;
    shownRevision.current = card.revision;
    live.current.input = merged.input;
    live.current.dirty = !sameInput(merged.input, live.current.base);
    setInput(merged.input);
    setNotice(invalidated(merged, t) || (card.revision > 1 ? t('updated') : ''));
  }, [card]);
  const save = () => {
    if (inFlight.current) return inFlight.current;
    if (streaming || !ready || loading.current || saveBlocked.current || requestId.current || !live.current.dirty) return Promise.resolve(!live.current.dirty);
    const work = Promise.resolve().then(async () => {
      try {
        while (live.current.dirty && !saveBlocked.current && !loading.current && !requestId.current) {
          const snapshot = live.current.input;
          live.current.dirty = false;
          setSaveState('saving');
          const value = await act({ action: 'save', cardId: card.id, revision: live.current.card.revision, version: live.current.record.version, input: snapshot });
          const acknowledged = mergeInput(live.current.card, value.input, false, value.cardRevision).input;
          const reconciled = mergeDraft(snapshot, live.current.input, acknowledged, live.current.card);
          commit(value);
          live.current.base = acknowledged;
          live.current.input = reconciled.input;
          live.current.dirty = !sameInput(reconciled.input, acknowledged);
          setInput(reconciled.input);
          updateConflicts(reconciled.conflicts);
          saveBlocked.current = reconciled.conflicts.length > 0;
          setError(''); setSaveState(live.current.dirty ? 'unsaved' : 'saved');
        }
        return !live.current.dirty;
      } catch (failure) {
        live.current.dirty = true;
        saveBlocked.current = true;
        setError(failure.message); setSaveState('saveFailed');
        return false;
      }
    });
    inFlight.current = work.finally(() => { inFlight.current = null; });
    return inFlight.current;
  };
  flush.current = save;
  useEffect(() => () => { void flush.current(); }, []);
  useEffect(() => { const timer = setTimeout(save, 350); return () => clearTimeout(timer); }, [input, streaming, ready, pending, conflicts]);
  const submit = async () => {
    if (busy.current || streaming || !ready || (!requestId.current && live.current.conflicts.length)) return;
    busy.current = true; setPending(true);
    try {
      if (!requestId.current) {
        if (!await save()) return;
        if (live.current.card.revision !== card.revision) {
          setNotice(t('reviewUpdate'));
          return;
        }
        const found = validateInput(live.current.card, live.current.input);
        setErrors(found);
        if (Object.keys(found).length) return;
      }
      setError('');
      requestId.current ??= crypto.randomUUID();
      const value = await act({ action: 'submit', cardId: card.id, revision: card.revision, version: live.current.record.version, input: live.current.input, requestId: requestId.current });
      if (value.errors) { setErrors(value.errors); requestId.current = null; }
      else {
        commit(value);
        live.current.base = mergeInput(live.current.card, value.input, false, value.cardRevision).input;
        live.current.dirty = !sameInput(live.current.input, live.current.base);
        requestId.current = null;
        setSaveState(live.current.dirty ? 'unsaved' : 'saved');
        setNotice(live.current.dirty ? t('originalSent') : '');
      }
    } catch (failure) {
      if (['draftChanged', 'cardChanged', 'invalidInput', 'pendingSubmission', 'readOnlyCard'].includes(failure.message)) {
        requestId.current = null;
        saveBlocked.current = true;
      }
      setError(failure.message);
    } finally { busy.current = false; setPending(false); }
  };
  return <div onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) void save(); }}><Runtime.Provider value={{ input, change, errors, pending, ready, retrying: !!requestId.current, streaming, t, notice, record, error, reload: load, saveState, activity, openFile, conflicts, resolveConflict }}><Box commands={commands} components={components} onAction={action => { if (action.name === 'submit') void submit(); }}><Card id={card.id} /></Box></Runtime.Provider></div>;
}

function CardError({ error, details, t }) {
  const [copied, setCopied] = useState('');
  const copy = async () => {
    try { await navigator.clipboard.writeText(JSON.stringify(details, null, 2)); setCopied(t('diagnosticCopied')); }
    catch { setCopied(t('diagnosticCopyFailed')); }
  };
  return <section className="gc-card gc-diagnostic" aria-label={t('invalidCard')}>
    <p role="alert" className="gc-error">{t(error)}</p>
    {details && <><p className="gc-secondary">{t('diagnosticLine').replace('{line}', String(details.line))}</p><ul>{details.issues.map((issue, i) => <li key={i}><code>{issue.path || '/'}</code>: {issue.message}</li>)}</ul><button type="button" onClick={copy}>{t('copyDiagnostic')}</button><span role="status">{copied}</span></>}
  </section>;
}

export function Fence({ code, streaming, useProjection, act, t, sessionId, openPath, loadImage }) {
  const projected = useProjection('delthinGenCard');
  const activity = useProjection('delthinGenCardActivity');
  const directory = useProjection('workingDirectory');
  const images = useProjection('delthinGenCardImages');
  const openFile = async path => {
    const absolute = /^(?:[a-zA-Z]:[\\/]|\/|\\\\)/.test(path);
    if (!absolute && typeof directory !== 'string') throw new Error('fileUnavailable');
    await openPath(absolute ? path : directory.replace(/[\\/]$/, '') + '/' + path);
  };
  const parsed = useMemo(() => { try { return parseFence(code, streaming); } catch (error) { return { error: error.message, details: error.details }; } }, [code, streaming]);
  if (parsed.error) return <CardError error={parsed.error} details={parsed.details} t={t} />;
  if (!parsed.card) return <p role="status">{t('streaming')}</p>;
  const latest = projected?.[parsed.card.id];
  if (!streaming && !latest) return <p role="status">{t(projected ? 'cardUnavailable' : 'loading')}</p>;
  if (latest && parsed.card.revision !== latest.firstRevision) return streaming ? <p role="status">{t('updating')}</p> : null;
  const card = latest && latest.card.revision >= parsed.card.revision ? latest.card : parsed.card;
  return <SessionImages.Provider key={`${sessionId}:${card.id}`} value={{ images, loadImage }}>
    {isReadOnlyCard(card)
      ? <DisplayCard card={card} t={t} activity={activity ?? {}} openFile={openFile} />
      : <Surface card={card} streaming={streaming && !latest} act={act} t={t} activity={activity ?? {}} openFile={openFile} />}
  </SessionImages.Provider>;
}
export const inject = ['slots', 'locale', 'remote', 'remote.commands', 'remote.session', 'uiConversation'];
export function apply(ctx) {
  registerCatalog({ catalogId: CATALOG, components: Object.fromEntries(KINDS.map(kind => [kind, { type: 'object', properties: { card: { type: 'object' } }, required: ['card'] }])) });
  ctx.effect(() => ctx.locale.register('delthin.genCard', { zh: { ...zh.ui, ...dataLocales.zh, ...contentLocales.zh }, en: { ...en.ui, ...dataLocales.en, ...contentLocales.en } }));
  ctx.effect(() => { const style = document.createElement('style'); style.textContent = css + '\n' + dataCss + '\n' + contentCss + '\n' + displayCss; document.head.append(style); return () => style.remove(); });
  ctx.slots.inject('conversation.chat.commandview', () => ctx.slots.register({
    name: 'conversation.chat.commandview', key: 'gen-card', id: '@delthin/dsh-gen-card', locale: 'delthin.genCard',
  }, ({ node, t }) => node.outcome?.kind === 'error' ? <p role="alert" className="gc-error">{t(node.outcome.text ?? 'requestFailed')}</p> : null));
  ctx.slots.inject('conversation.chat.markdown.fence', () => ctx.slots.register({
    name: 'conversation.chat.markdown.fence', key: 'gen-card', id: '@delthin/dsh-gen-card', locale: 'delthin.genCard',
    inject: sessionId => ({
      loadImage: attachment => ctx.uiConversation.imageUrl(sessionId, attachment),
      openPath: async path => {
        const desktop = ctx.get('remote.desktopFiles');
        const capability = desktop ? await desktop.canOpen() : await ctx.remote.session.canOpenWorkspacePath();
        if (!capability.ok || !capability.value) throw new Error('fileUnavailable');
        const response = desktop ? await desktop.open({ path }) : await ctx.remote.session.openWorkspacePath({ path });
        if (!response.ok) throw new Error('fileUnavailable');
      },
      act: async request => {
        const response = await ctx.remote.commands.execute(sessionId, '/gen-card ' + JSON.stringify(request), []);
        if (!response.ok) throw new Error('requestFailed');
        const result = response.value?.result;
        if (result?.kind !== 'success') throw new Error(result?.text ?? 'requestFailed');
        return JSON.parse(result.text);
      },
    }),
  }, Fence));
}

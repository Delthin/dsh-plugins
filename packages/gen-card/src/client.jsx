import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import Box from '@ant-design/x-card/es/A2UI/Box';
import Card from '@ant-design/x-card/es/A2UI/Card';
import { registerCatalog } from '@ant-design/x-card/es/A2UI/catalog';
import { CATALOG, KINDS, commandsFor, emptyRecord, mergeInput, parseFence, reflow, validateInput, isReadOnlyCard } from '../core.js';
import zh from '../locale/zh.json';
import en from '../locale/en.json';
import css from './style.css';
import { PlanInput } from './plan-input.jsx';
import { DataCard, dataCss, progressSummary, resultsSummary } from './data-cards.jsx';
import { ContentCard, contentCss } from './content-cards.jsx';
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
          <img src={item.image} alt={item.imageAlt ?? item.title} loading="lazy" referrerPolicy="no-referrer" />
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

function Comparison({ card, input, change, t, different }) {
  const name = React.useId();
  const columns = card.columns.filter(column => !different || new Set(card.items.map(item => item.attributes?.[column.id] ?? '')).size > 1);
  return <div className="gc-table-scroll" tabIndex={0} role="region" aria-label={card.title}>
    <table className="gc-comparison-table">
      <thead><tr>
        <th scope="col">{t('attribute')}</th>
        {card.items.map(item => <th key={item.id} scope="col" data-selected={input.selected.includes(item.id)}>
          <label><input type="radio" name={name} checked={input.selected.includes(item.id)} disabled={item.disabled} onChange={() => change({ ...input, selected: [item.id] })} />{item.title}</label>
        </th>)}
      </tr></thead>
      <tbody>{columns.map(column => <tr key={column.id}>
        <th scope="row">{column.label}</th>
        {card.items.map(item => <td key={item.id} data-selected={input.selected.includes(item.id)}>{item.attributes?.[column.id] ?? '—'}</td>)}
      </tr>)}</tbody>
    </table>
    {!columns.length && <p className="gc-secondary">{t('noDifferences')}</p>}
  </div>;
}

function Plan({ input, change, t }) {
  const edit = (index, patch) => {
    const entries = reflow(input.entries.map((entry, i) => i === index ? { ...entry, ...patch } : entry), index);
    change({ ...input, entries, edited: [...new Set([...input.edited, ...entries.filter((entry, i) => entry !== input.entries[i]).map(entry => entry.id)])] });
  };
  const move = (index, delta) => {
    const entries = [...input.entries];
    [entries[index], entries[index + delta]] = [entries[index + delta], entries[index]];
    if (!entries[0].confirmed) entries[0] = { ...entries[0], start: input.entries[0].start };
    const flowed = reflow(entries);
    change({ ...input, entries: flowed, planOrder: flowed.map(entry => entry.id), edited: [...new Set([...input.edited, ...flowed.map(entry => entry.id)])] });
  };
  return <div className="gc-plan">{input.entries.map((entry, index) => <div className="gc-plan-row" key={entry.id} data-confirmed={!!entry.confirmed}>
    <span className="gc-plan-grip" aria-hidden="true"><IconGrip size={14} /></span>
    <PlanInput t={t} aria-label={`${t('start')} ${entry.title}`} type="time" value={entry.start} disabled={entry.confirmed} onValue={start => edit(index, { start })} />
    <PlanInput t={t} aria-label={`${t('activity')} ${index + 1}`} value={entry.title} maxLength={240} pattern=".*\S.*" disabled={entry.confirmed} onValue={title => edit(index, { title })} />
    <label className="gc-duration"><PlanInput t={t} aria-label={`${t('duration')} ${entry.title}`} type="number" min="1" max="1440" step="1" value={entry.duration} disabled={entry.confirmed} onValue={duration => edit(index, { duration })} /><span>{t('minutes')}</span></label>
    <div className="gc-plan-actions">
      <span className="gc-plan-move">
        <button type="button" className="gc-icon" disabled={index === 0 || entry.confirmed || input.entries[index - 1]?.confirmed} aria-label={`${t('up')} ${entry.title}`} onClick={() => move(index, -1)}><IconArrowUp size={14} /></button>
        <button type="button" className="gc-icon" disabled={index === input.entries.length - 1 || entry.confirmed || input.entries[index + 1]?.confirmed} aria-label={`${t('down')} ${entry.title}`} onClick={() => move(index, 1)}><IconArrowDown size={14} /></button>
      </span>
      <label className="gc-toggle gc-plan-confirm"><input type="checkbox" checked={!!entry.confirmed} onChange={event => edit(index, { confirmed: event.target.checked })} />{t('confirmed')}</label>
    </div>
  </div>)}</div>;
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
  const addPlanEntry = () => safeChange({ ...input, entries: reflow([...input.entries, { id: 'user-' + crypto.randomUUID(), title: t('newActivity'), start: '09:00', duration: 30 }]) });

  let headingRight = null;
  if (progress) headingRight = <span className="gc-heading-count">{progress.completed} / {progress.total}</span>;
  else if (card.kind === 'Selection' || card.kind === 'Media') {
    const count = card.items?.length ?? 0;
    headingRight = <span className="gc-heading-count">{t(count === 1 ? 'itemCountOne' : 'itemCount').replace('{count}', String(count))}</span>;
  }
  else if (card.kind === 'Comparison') headingRight = <label className="gc-switch-label"><span>{t('differences')}</span><input type="checkbox" className="gc-switch" checked={different} onChange={event => setDifferent(event.target.checked)} /></label>;
  else if (card.kind === 'Plan') headingRight = <button type="button" className="gc-text-button" disabled={controlsDisabled || input.entries.length >= 40} onClick={addPlanEntry}><IconPlus size={14} />{t('add')}</button>;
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
    <form noValidate onSubmit={event => { event.preventDefault(); if (retrying || event.currentTarget.reportValidity()) onAction('submit', { input }); }}>
      <fieldset disabled={controlsDisabled}>
        {['Selection', 'Media'].includes(card.kind) && <Choices card={card} input={input} change={safeChange} t={t} />}
        {card.kind === 'Comparison' && <Comparison card={card} input={input} change={safeChange} t={t} different={different} />}
        {card.kind === 'Plan' && <Plan input={input} change={safeChange} t={t} />}
        {<><DataCard card={card} input={input} change={safeChange} t={t} activity={activity} openFile={openFile} /><ContentCard card={card} input={input} change={safeChange} t={t} activity={activity} openFile={openFile} /></>}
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
      <footer><span role="status">{pending ? t('submitting') : streaming ? t('streaming') : record.request?.status === 'accepted' && sameInput(record.request.input, input) ? t('sent') : t(saveState || 'local')}</span><button type="submit" className="gc-primary" disabled={pending || !ready || streaming || (!retrying && conflicts.length > 0)}>{pending ? t('submitting') : retrying ? t('retrySubmission') : card.submitLabel ?? (['Comparison', 'Tradeoff'].includes(card.kind) && selected ? `${t('confirmChoice')} ${selected.title}` : t('submit'))}</button></footer>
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
      const remote = mergeInput(live.current.card, value.input, streaming).input;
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
          const acknowledged = mergeInput(live.current.card, value.input).input;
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
        const found = validateInput(live.current.card, live.current.input);
        setErrors(found);
        if (Object.keys(found).length) return;
      }
      setError('');
      requestId.current ??= crypto.randomUUID();
      const value = await act({ action: 'submit', cardId: card.id, revision: live.current.card.revision, version: live.current.record.version, input: live.current.input, requestId: requestId.current });
      if (value.errors) { setErrors(value.errors); requestId.current = null; }
      else {
        commit(value);
        live.current.base = mergeInput(live.current.card, value.input).input;
        live.current.dirty = !sameInput(live.current.input, live.current.base);
        requestId.current = null;
        setSaveState(live.current.dirty ? 'unsaved' : 'saved');
        setNotice(t(live.current.dirty ? 'originalSent' : 'sent'));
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

export function Fence({ code, streaming, useProjection, act, t, sessionId, openPath }) {
  const projected = useProjection('delthinGenCard');
  const activity = useProjection('delthinGenCardActivity');
  const directory = useProjection('workingDirectory');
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
  if (isReadOnlyCard(card)) {
    return <section className="gc-card" data-gen-card={card.id} aria-label={card.title}>
      <header>
        <div className="gc-heading">
          <h3>{card.title}</h3>
          {card.kind === 'Progress' && <div className="gc-heading-right"><span className="gc-heading-count">{progressSummary(card, activity ?? {}, t)}</span></div>}
        </div>
        {card.description && <p>{card.description}</p>}
      </header>
      <DataCard card={card} t={t} activity={activity ?? {}} />
      <ContentCard card={card} t={t} activity={activity ?? {}} openFile={openFile} />
    </section>;
  }
  return <Surface key={`${sessionId}:${card.id}`} card={card} streaming={streaming && !latest} act={act} t={t} activity={activity ?? {}} openFile={openFile} />;
}
export const inject = ['slots', 'locale', 'remote', 'remote.commands', 'remote.session'];
export function apply(ctx) {
  registerCatalog({ catalogId: CATALOG, components: Object.fromEntries(KINDS.map(kind => [kind, { type: 'object', properties: { card: { type: 'object' } }, required: ['card'] }])) });
  ctx.effect(() => ctx.locale.register('delthin.genCard', { zh: { ...zh.ui, ...dataLocales.zh, ...contentLocales.zh }, en: { ...en.ui, ...dataLocales.en, ...contentLocales.en } }));
  ctx.effect(() => { const style = document.createElement('style'); style.textContent = css + '\n' + dataCss + '\n' + contentCss; document.head.append(style); return () => style.remove(); });
  ctx.slots.inject('conversation.chat.commandview', () => ctx.slots.register({
    name: 'conversation.chat.commandview', key: 'gen-card', id: '@delthin/dsh-gen-card', locale: 'delthin.genCard',
  }, ({ node, t }) => node.outcome?.kind === 'error' ? <p role="alert" className="gc-error">{t(node.outcome.text ?? 'requestFailed')}</p> : null));
  ctx.slots.inject('conversation.chat.markdown.fence', () => ctx.slots.register({
    name: 'conversation.chat.markdown.fence', key: 'gen-card', id: '@delthin/dsh-gen-card', locale: 'delthin.genCard',
    inject: sessionId => ({ openPath: async path => {
      const capability = await ctx.remote.session.canOpenWorkspacePath();
      if (!capability.ok || !capability.value) throw new Error('fileUnavailable');
      const response = await ctx.remote.session.openWorkspacePath({ path });
      if (!response.ok) throw new Error('fileUnavailable');
    }, act: async request => {
      const response = await ctx.remote.commands.execute(sessionId, '/gen-card ' + JSON.stringify(request), []);
      if (!response.ok) throw new Error('requestFailed');
      const result = response.value?.result;
      if (result?.kind !== 'success') throw new Error(result?.text ?? 'requestFailed');
      return JSON.parse(result.text);
    } }),
  }, Fence));
}

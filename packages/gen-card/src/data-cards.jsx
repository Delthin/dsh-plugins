import React, { useMemo, useState } from 'react';
import { weightedScores, effectiveTasks, taskLeaves, toggleTask, checklistProgress, stageProgress, csvText } from '../cards/helpers.js';
import { position, shareLabel } from '../cards/shared.js';
import { chartWindow, mergeChart } from '../cards/chart.js';
import { downloadText } from './download.js';
import css from './data-cards.css';
import {
  IconAlertCircle,
  IconCheck,
  IconCheckCircle,
  IconChevronDown,
  IconClockCircle,
  IconClose,
  IconDownload,
  IconPlus,
  IconSearch,
} from './icons.jsx';

export const dataCss = css;

const fill = (template, values) => template.replace(/\{(\w+)\}/g, (_, key) => String(values[key] ?? ''));
// fmt (significant digits) is for axis ticks and derived ratios so small non-zero readings never collapse to 0.
// raw keeps detail tables, metrics, bounds and point readings exact (String, same as csvText) for CSV cross-check.
const numberFormat = new Intl.NumberFormat('en-US', { maximumSignificantDigits: 6, useGrouping: false });
const fmt = value => typeof value === 'number' ? numberFormat.format(value) : String(value ?? '');
const raw = value => String(value ?? '');
const cellText = (value, t) => value === null || value === undefined ? '—' : typeof value === 'boolean' ? t(value ? 'data_true' : 'data_false') : String(value);
const unitLabel = (label, unit) => `${label} (${unit})`;

export function progressSummary(card, activity = {}, t) {
  const stages = (card.stages ?? []).map(stage => stageProgress(stage, activity));
  const current = stages.findIndex(entry => entry.status === 'running' || entry.status === 'error');
  const allReturned = stages.length > 0 && stages.every(entry => entry.status === 'success');
  return allReturned
    ? fill(t('data_stageAllDone'), { total: stages.length })
    : fill(t('data_stageStep'), { step: (current >= 0 ? current : stages.filter(entry => entry.status === 'success').length) + 1, total: stages.length });
}

export function resultsSummary(card, activity = {}, t) {
  const counts = { success: 0, error: 0, pending: 0 };
  for (const row of card.rows ?? []) counts[resultStatus(row, activity)]++;
  return fill(t('data_resultsSummary'), { total: card.rows?.length ?? 0, ...counts });
}

// ---- Tradeoff ----

function Tradeoff({ card, input, change, t }) {
  const name = React.useId();
  const [showBasis, setShowBasis] = useState(false);
  const weights = Object.fromEntries(card.criteria.map(criterion => [criterion.id, input.weights?.[criterion.id] ?? criterion.weight]));
  const total = card.criteria.reduce((sum, criterion) => sum + weights[criterion.id], 0);
  const scores = weightedScores(card, weights);
  const setWeight = (id, value) => change({ ...input, weights: { ...input.weights, [id]: value } });
  // Two criteria share one balance slider: moving it writes both weights, sum fixed at 100.
  const pair = card.criteria.length === 2 ? card.criteria : null;
  const balance = pair && total ? weights[pair[0].id] / total * 100 : 0;
  const weightLabel = criterion => {
    const weight = weights[criterion.id];
    return total ? shareLabel(weight / total * 100, weight > 0 && weight < total) : '—';
  };
  const setBalance = value => change({ ...input, weights: { ...weights, [pair[0].id]: value, [pair[1].id]: Number((100 - value).toFixed(2)) } });
  return <div className="gcd-tradeoff">
    {pair ? <div className="gcd-balance">
      <span className="gcd-balance-end">{pair[0].label}</span>
      <div className="gcd-balance-track">
        <input type="range" min="0" max="100" step="0.01" value={balance} style={{ '--gc-range-pct': `${balance}%` }} aria-label={`${t('data_weight')} ${pair[0].label} / ${pair[1].label}`} onChange={event => setBalance(Number(event.target.value))} />
        <div className="gcd-balance-readout">{pair.map(criterion => <span className="gcd-num" key={criterion.id}>{criterion.label} {weightLabel(criterion)}</span>)}</div>
      </div>
      <span className="gcd-balance-end">{pair[1].label}</span>
    </div> : <div className="gcd-sliders">{card.criteria.map(criterion => <label key={criterion.id} className="gcd-slider">
      <span className="gcd-slider-head"><span>{criterion.label}</span><span className="gcd-num">{raw(weights[criterion.id])}{total > 0 && <span className="gcd-muted"> · {t('data_normalizedWeight')} {weightLabel(criterion)}</span>}</span></span>
      <input type="range" min="0" max="100" step="0.01" value={weights[criterion.id]} style={{ '--gc-range-pct': `${weights[criterion.id]}%` }} aria-label={`${t('data_weight')} ${criterion.label}`} onChange={event => setWeight(criterion.id, Number(event.target.value))} />
    </label>)}</div>}
    {total === 0 && <p role="alert" className="gc-error">{t('data_zeroWeights')}</p>}
    <div className="gcd-items">{card.items.map(item => {
      const score = scores.find(entry => entry.id === item.id)?.score;
      const selected = input.selected.includes(item.id);
      return <div key={item.id} className="gcd-item" data-selected={selected}>
        <label className="gcd-item-head"><input type="radio" name={name} checked={selected} disabled={item.disabled} onChange={() => change({ ...input, selected: [item.id] })} /><strong>{item.title}</strong></label>
        {item.description && <p className="gcd-muted gcd-item-desc">{item.description}</p>}
        <dl className="gcd-metrics">{card.criteria.map(criterion => <div key={criterion.id}><dt>{criterion.label}</dt><dd className="gcd-num">{raw(item.metrics[criterion.id])} {criterion.unit}</dd></div>)}{Object.entries(item.attributes ?? {}).map(([key, value]) => <div key={key}><dt>{card.columns?.find(column => column.id === key)?.label ?? key}</dt><dd className="gcd-num">{value}</dd></div>)}</dl>
        <div className="gcd-score"><span>{t('data_score')}</span><strong className="gcd-num" data-selected={selected}>{score === null ? '—' : fmt(score)}</strong></div>
      </div>;
    })}</div>
    <button type="button" className="gcd-basis-toggle" aria-expanded={showBasis} onClick={() => setShowBasis(!showBasis)}>
      <span aria-hidden="true" className="gc-chevron" data-open={showBasis}><IconChevronDown size={15} /></span>
      {t('data_calcBasis')}
    </button>
    {showBasis && <div className="gcd-basis">
      <p className="gcd-muted">{t('data_tradeoffHint')}</p>
      <div className="gc-table-scroll" tabIndex={0} role="region" aria-label={t('data_calcBasis')}>
        <table>
          <thead><tr><th scope="col">{t('data_metric')}</th><th scope="col">{t('data_bounds')}</th><th scope="col">{t('data_weight')}</th>{card.items.map(item => <th key={item.id} scope="col">{item.title}</th>)}</tr></thead>
          <tbody>{card.criteria.map(criterion => <tr key={criterion.id}>
            <th scope="row">{criterion.label}<span className="gcd-muted gcd-basis-dir">{t(criterion.direction === 'higher' ? 'data_higherBetter' : 'data_lowerBetter')}</span></th>
            <td className="gcd-num">{raw(criterion.min)}–{raw(criterion.max)} {criterion.unit}</td>
            <td className="gcd-num">{raw(weights[criterion.id])}{total > 0 && ` (${weightLabel(criterion)})`}</td>
            {card.items.map(item => {
              const normalized = position(item.metrics[criterion.id], criterion.min, criterion.max);
              const directed = criterion.direction === 'higher' ? normalized : 1 - normalized;
              return <td key={item.id} className="gcd-num">{fmt(directed * 100)} × {weightLabel(criterion)}</td>;
            })}
          </tr>)}</tbody>
        </table>
      </div>
    </div>}
  </div>;
}

// ---- Checklist ----

function Checklist({ card, input, change, t }) {
  const [expanded, setExpanded] = useState({});
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState('');
  const tasks = effectiveTasks(card, input);
  const checked = new Set(input.checked ?? []);
  const progress = checklistProgress(tasks, input.checked ?? []);
  const childrenOf = id => tasks.filter(task => task.parentId === id);
  const isDone = id => taskLeaves(tasks, id).every(leaf => checked.has(leaf));
  function remove(task) {
    const removedLeaves = new Set(taskLeaves(tasks, task.id));
    const checkedNext = (input.checked ?? []).filter(id => !removedLeaves.has(id));
    if ((input.addedTasks ?? []).some(entry => entry.id === task.id)) {
      change({ ...input, addedTasks: input.addedTasks.filter(entry => entry.id !== task.id), checked: checkedNext });
    } else {
      change({ ...input, removedTasks: [...new Set([...(input.removedTasks ?? []), task.id])], checked: checkedNext });
    }
  }
  function add() {
    const title = draft.trim();
    if (!title || (input.addedTasks ?? []).length >= 100) return;
    change({ ...input, addedTasks: [...(input.addedTasks ?? []), { id: 'user-' + crypto.randomUUID(), title: title.slice(0, 240) }] });
    setDraft('');
    setAdding(false);
  }
  function renderTask(task, depth) {
    const children = childrenOf(task.id);
    const done = isDone(task.id);
    const open = !!expanded[task.id];
    const expandable = children.length > 0 || !!task.description;
    return <div key={task.id} className="gcd-task" style={{ '--gcd-depth': depth }}>
      <div className="gcd-task-row" data-done={done}>
        <label><input type="checkbox" checked={done} onChange={event => change({ ...input, checked: toggleTask(tasks, input.checked ?? [], task.id, event.target.checked) })} /><span>{task.title}</span></label>
        <button type="button" className="gc-icon gcd-remove" aria-label={`${t('data_removeTask')} ${task.title}`} onClick={() => remove(task)}><IconClose size={14} /></button>
        {expandable && <button type="button" className="gc-icon" aria-expanded={open} aria-label={`${t(open ? 'collapse' : 'expand')} ${task.title}`} onClick={() => setExpanded({ ...expanded, [task.id]: !open })}>
          <span aria-hidden="true" className="gc-chevron" data-open={open}><IconChevronDown size={15} /></span>
        </button>}
      </div>
      {task.description && open && <p className="gcd-muted gcd-task-desc">{task.description}</p>}
      {open && children.map(child => renderTask(child, depth + 1))}
    </div>;
  }
  return <div className="gcd-checklist">
    <div className="gcd-bar" role="progressbar" aria-valuemin={0} aria-valuemax={progress.total} aria-valuenow={progress.completed} aria-label={card.title}><span style={{ width: progress.total ? `${progress.completed / progress.total * 100}%` : '0%' }} /></div>
    <div className="gcd-groups">{tasks.filter(task => !task.parentId).map(task => <div key={task.id} className="gcd-group">{renderTask(task, 0)}</div>)}</div>
    {!tasks.length && <p className="gcd-muted">{t('data_checklistEmpty')}</p>}
    {adding ? <div className="gcd-add">
      <input type="text" autoFocus value={draft} maxLength={240} placeholder={t('data_newTaskTitle')} aria-label={t('data_newTaskTitle')} onChange={event => setDraft(event.target.value)} onKeyDown={event => { if (event.key === 'Enter' && !event.nativeEvent?.isComposing && event.keyCode !== 229) { event.preventDefault(); add(); } if (event.key === 'Escape') { setAdding(false); setDraft(''); } }} />
      <button type="button" className="gc-primary" disabled={!draft.trim() || (input.addedTasks ?? []).length >= 100} onClick={add}>{t('data_confirmAdd')}</button>
      <button type="button" onClick={() => { setAdding(false); setDraft(''); }}>{t('data_cancelAdd')}</button>
    </div> : <button type="button" className="gcd-add-trigger" disabled={(input.addedTasks ?? []).length >= 100} onClick={() => setAdding(true)}><IconPlus size={14} />{t('data_addTask')}</button>}
  </div>;
}

// ---- Progress ----

const callStatusKey = { running: 'data_callRunning', success: 'data_callReturned', error: 'data_callFailed' };
const activityCall = (activity, id) => Object.hasOwn(activity, id) ? activity[id] : undefined;

function Progress({ card, activity = {}, t }) {
  const [expanded, setExpanded] = useState({});
  const stages = card.stages.map(stage => ({ stage, ...stageProgress(stage, activity) }));
  return <div className="gcd-progress">
    <ol className="gcd-stages">{stages.map(({ stage, status, completed, total }, index) => {
      const open = !!expanded[stage.id];
      return <li key={stage.id} className="gcd-stage" data-status={status}>
        <div className="gcd-stage-row">
          <span className="gcd-dot" aria-hidden="true">
            {status === 'success' ? <IconCheck size={12} /> : status === 'error' ? '!' : ''}
          </span>
          <div className="gcd-stage-main">
            <button type="button" className="gcd-stage-title" aria-expanded={open} onClick={() => setExpanded({ ...expanded, [stage.id]: !open })}>
              <strong>{stage.title}</strong>
              <span className="gcd-stage-meta">
                <span className="gcd-muted gcd-num">{total ? status === 'pending' ? t('data_callWaiting') : fill(t('data_callsReturned'), { done: completed, total }) : t('data_noCalls')}</span>
                <span className="gc-chevron gcd-muted" data-open={open}><IconChevronDown size={15} /></span>
              </span>
            </button>
            {stage.description && <p className="gcd-muted">{stage.description}</p>}
            {open && <div className="gcd-call-list">
              {!stage.callIds.length && <p className="gcd-muted">{t('data_noCalls')}</p>}
              {stage.callIds.map(id => {
                const call = activityCall(activity, id);
                return <div key={id} className="gcd-call" data-status={call?.status ?? 'waiting'}>
                  <span className="gcd-call-name">{call?.name ?? id}</span>
                  <span className="gcd-call-status">{t(call ? callStatusKey[call.status] : 'data_callWaiting')}</span>
                  {call?.detail && <pre className="gcd-call-detail">{call.detail}</pre>}
                </div>;
              })}
            </div>}
          </div>
        </div>
        {index < stages.length - 1 && <span className="gcd-stage-line" aria-hidden="true" />}
      </li>;
    })}</ol>
  </div>;
}

// ---- Results ----

function resultStatus(row, activity) {
  if (row.callId) {
    const call = activityCall(activity, row.callId);
    if (!call) return 'pending';
    if (call.status === 'error') return 'error';
    if (call.status === 'running') return 'pending';
    return row.status ?? 'pending';
  }
  return row.status ?? 'pending';
}

function Results({ card, input, change, t, activity = {} }) {
  const [filter, setFilter] = useState('all');
  const [expanded, setExpanded] = useState({});
  const rows = card.rows.map(row => ({ ...row, resolved: resultStatus(row, activity) }));
  const counts = { success: 0, error: 0, pending: 0 };
  for (const row of rows) counts[row.resolved]++;
  const visible = filter === 'all' ? rows : rows.filter(row => row.resolved === filter);
  const selected = new Set(input.selected);
  const toggle = id => change({ ...input, selected: selected.has(id) ? input.selected.filter(key => key !== id) : [...input.selected, id] });
  const statusIcon = status => status === 'success'
    ? <IconCheckCircle size={15} />
    : status === 'error'
      ? <IconAlertCircle size={15} />
      : <IconClockCircle size={14} />;
  return <div className="gcd-results">
    <div className="gcd-tabs" role="group" aria-label={card.title}>
      {[['all', rows.length], ['success', counts.success], ['error', counts.error], ['pending', counts.pending]].map(([key, count]) => <button key={key} type="button" data-active={filter === key} aria-pressed={filter === key} onClick={() => setFilter(key)}>
        {key === 'all' ? fill(t('data_filterAll'), { count }) : `${t('data_status' + key[0].toUpperCase() + key.slice(1))} ${count}`}
      </button>)}
    </div>
    <div className="gcd-result-list">{visible.map(row => {
      const open = !!expanded[row.id];
      const call = row.callId ? activityCall(activity, row.callId) : null;
      return <div key={row.id} className="gcd-result" data-selected={selected.has(row.id)}>
        <div className="gcd-result-row">
          {change ? <label><input type="checkbox" checked={selected.has(row.id)} aria-label={`${t('data_selectRow')} ${row.title}`} onChange={() => toggle(row.id)} /><span>{row.title}</span></label> : <div className="gcv-result"><strong>{row.title}</strong>{row.detail && <p>{row.detail}</p>}</div>}
          <span className="gcd-status" data-status={row.resolved}>{statusIcon(row.resolved)}{t('data_status' + row.resolved[0].toUpperCase() + row.resolved.slice(1))}</span>
          {(change && row.detail || call) && <button type="button" className="gc-icon" aria-expanded={open} aria-label={`${t(open ? 'collapse' : 'expand')} ${row.title}`} onClick={() => setExpanded({ ...expanded, [row.id]: !open })}>
            <span className="gc-chevron" data-open={open}><IconChevronDown size={15} /></span>
          </button>}
        </div>
        {open && <div className="gcd-result-detail">
          {change && row.detail && <p>{row.detail}</p>}
          {row.callId && <p className="gcd-muted">{call ? `${call.name} · ${t(callStatusKey[call.status])}` : t('data_callWaiting')}{row.status && call?.status === 'success' && ` · ${t('data_businessStatus')}: ${t('data_status' + row.status[0].toUpperCase() + row.status.slice(1))}`}</p>}
          {call?.detail && <pre className="gcd-call-detail">{call.detail}</pre>}
        </div>}
      </div>;
    })}</div>
    {change && <p className="gcd-muted gcd-result-foot">{t('data_selectedCount').replace('{count}', String(input.selected.length))} · {t('data_resultHint')}</p>}
  </div>;
}

// ---- shared chart helpers ----

function chartControls(card, input, change) {
  const win = chartWindow(card, input);
  const series = win.shown.map(entry => entry.id);
  const setChart = patch => {
    const chart = { series, from: win.from, to: win.to, ...patch };
    change(mergeChart(card, { ...input, chart }).input);
  };
  return { ...win, series, setChart };
}

function SeriesTable({ card, win, input, change, t, shown = win.shown }) {
  return <div className="gc-table-scroll" tabIndex={0} role="region" aria-label={card.title}>
    <table className="gcd-series-table">
      <thead><tr><th scope="col">{t('data_point')}</th>{shown.map(series => <th key={series.id} scope="col">{unitLabel(series.label, series.unit)}</th>)}</tr></thead>
      <tbody>{win.points.map((point, index) => <tr key={point.id} data-selected={input.selected.includes(point.id)}>
        <th scope="row">{change ? <button type="button" className="gcd-row-button" aria-pressed={input.selected.includes(point.id)} onClick={() => change({ ...input, selected: [point.id] })}>{point.label}</button> : point.label}</th>
        {shown.map(series => <td key={series.id} className="gcd-num">{raw(series.points[win.from + index].value)}</td>)}
      </tr>)}</tbody>
    </table>
  </div>;
}

function exportSeries(win, filename, t, shown = win.shown) {
  const labelKey = Symbol('point');
  const columns = [{ id: labelKey, label: t('data_point') }, ...shown.map(series => ({ id: series.id, label: unitLabel(series.label, series.unit) }))];
  const rows = win.points.map((point, index) => ({ cells: {
    [labelKey]: point.label, ...Object.fromEntries(shown.map(series => [series.id, series.points[win.from + index].value])),
  } }));
  downloadText(filename, csvText(columns, rows));
}

// ---- Trend ----

function Trend({ card, input, change, t }) {
  const display = card.mode === 'display';
  const win = chartControls(card, input, change);
  const { points, setChart } = win;
  const seriesColors = new Map(card.series.map((series, index) => [series.id, index % 4]));
  const units = [...new Set(win.shown.map(series => series.unit))];
  const groups = units.map(unit => win.shown.filter(series => series.unit === unit));
  const cursorIndex = points.findIndex(point => input.selected.includes(point.id));
  const selectedIndex = display && cursorIndex < 0 ? points.length - 1 : cursorIndex;
  const selectedPoint = selectedIndex >= 0 ? points[selectedIndex] : null;
  const move = delta => {
    const base = selectedIndex >= 0 ? selectedIndex + delta : delta > 0 ? 0 : points.length - 1;
    const next = Math.max(0, Math.min(points.length - 1, base));
    change({ ...input, selected: [points[next].id] });
  };
  const axisLabel = value => display && fmt(value).length > 7 ? value.toExponential(1) : fmt(value);
  const W = 600, H = display ? 244 : 224, PAD = { l: display ? 100 : 46, r: 22, t: 18, b: display ? 40 : 30 };
  const x = index => points.length === 1 ? (PAD.l + W - PAD.r) / 2 : PAD.l + index / (points.length - 1) * (W - PAD.l - PAD.r);
  const tickStep = Math.max(1, Math.ceil(points.length / (display ? 6 : 8)));
  const tickIndexes = points.map((_, index) => index).filter(index => index % tickStep === 0 || index === points.length - 1);
  return <div className="gcd-chart">
    {!display && <div className="gcd-chart-controls">
      <div className="gcd-chart-series-checks">
        {card.series.map((series, index) => <label key={series.id} className="gc-toggle">
          <input type="checkbox" checked={win.series.includes(series.id)} disabled={win.series.length === 1 && win.series.includes(series.id)} onChange={event => setChart({ series: event.target.checked ? [...win.series, series.id] : win.series.filter(id => id !== series.id) })} />
          <span className="gcd-series-swatch" data-series={index % 4} aria-hidden="true" />
          <span>{series.label}</span>
        </label>)}
      </div>
      <div className="gcd-chart-ranges">
        <label className="gcd-range">{t('data_from')}<select value={win.from} onChange={event => setChart({ from: Number(event.target.value) })}>{win.labels.map((point, index) => <option key={point.id} value={index}>{point.label}</option>)}</select></label>
        <label className="gcd-range">{t('data_to')}<select value={win.to} onChange={event => setChart({ to: Number(event.target.value) })}>{win.labels.map((point, index) => <option key={point.id} value={index}>{point.label}</option>)}</select></label>
      </div>
    </div>}
    {win.inverted && <p role="alert" className="gc-error">{t('data_rangeInvalid')}</p>}
    {!win.inverted && groups.map(group => {
      const values = group.flatMap(series => series.points.slice(win.from, win.to + 1).map(point => point.value));
      const lo = Math.min(...values), hi = Math.max(...values);
      const y = value => PAD.t + (hi === lo ? 0.5 : 1 - position(value, lo, hi)) * (H - PAD.t - PAD.b);
      return <figure key={group[0].unit} className="gcd-figure">
        <div className="gcd-figure-head">
          {display ? <figcaption className="gcv-readings" aria-live="polite">
            <strong>{selectedPoint.label}</strong>
            {group.map(series => <span key={series.id}><i className="gcd-series-swatch" data-series={seriesColors.get(series.id)} aria-hidden="true" />{series.label} <b>{series.points[selectedIndex].value} {series.unit}</b></span>)}
          </figcaption> : <>
            <figcaption className="gcd-muted">{unitLabel(group.map(series => series.label).join(' · '), group[0].unit)}</figcaption>
            {selectedPoint && <div className="gcd-readout-pill">
              <strong>{selectedPoint.label}</strong>
              {group.map(series => <span key={series.id}>{series.label} {raw(series.points[win.from + selectedIndex].value)}{series.unit}</span>)}
            </div>}
          </>}
        </div>
        <div className="gcd-chart-scroll" tabIndex={0} role="region" aria-label={`${card.title} · ${group[0].unit}`}>
          <svg viewBox={`0 0 ${W} ${H}`} style={display ? undefined : { minWidth: W }} role="img" tabIndex={0}
            aria-label={`${card.title} · ${group[0].unit} · ${t('data_chartKeys')}`}
            onPointerMove={display ? event => {
              const rect = event.currentTarget.getBoundingClientRect();
              const fraction = ((event.clientX - rect.left) * W / rect.width - PAD.l) / (W - PAD.l - PAD.r);
              const index = Math.round(Math.min(1, Math.max(0, fraction)) * (points.length - 1));
              if (index !== selectedIndex) change({ selected: [points[index].id] });
            } : undefined}
            onKeyDown={event => { if (event.key === 'ArrowLeft') { event.preventDefault(); move(-1); } if (event.key === 'ArrowRight') { event.preventDefault(); move(1); } }}>
            {(hi === lo ? [lo] : [lo, lo / 2 + hi / 2, hi]).map((value, index) => <g key={index}><line x1={PAD.l} x2={W - PAD.r} y1={y(value)} y2={y(value)} className={index === 0 ? 'gcd-axis' : 'gcd-grid'} /><text x={PAD.l - 8} y={y(value) + 4} textAnchor="end" className="gcd-tick">{axisLabel(value)}</text></g>)}
            <line x1={PAD.l} x2={PAD.l} y1={PAD.t} y2={H - PAD.b} className="gcd-axis" />
            {tickIndexes.map(index => <text key={points[index].id} x={x(index)} y={H - 8} textAnchor={index === 0 ? 'start' : index === points.length - 1 ? 'end' : 'middle'} className={index > 0 && index < points.length - 1 ? 'gcd-tick gcv-intermediate' : 'gcd-tick'}><title>{points[index].label}</title>{Array.from(points[index].label).length > 5 ? Array.from(points[index].label).slice(0, 4).join('') + '…' : points[index].label}</text>)}
            {selectedIndex >= 0 && <line x1={x(selectedIndex)} x2={x(selectedIndex)} y1={PAD.t} y2={H - PAD.b} className="gcd-cursor" />}
            {group.map(series => <g key={series.id} className="gcd-series" data-series={seriesColors.get(series.id)}>
              <polyline fill="none" points={series.points.slice(win.from, win.to + 1).map((point, index) => `${x(index)},${y(point.value)}`).join(' ')} />
              {series.points.slice(win.from, win.to + 1).map((point, index) => {
                const isSelected = selectedIndex === index;
                return <circle key={point.id} cx={x(index)} cy={y(point.value)} r={isSelected ? 5 : 3.5} data-selected={isSelected} onClick={() => change({ ...input, selected: [point.id] })}><title>{`${series.label} · ${point.label}: ${raw(point.value)} ${series.unit}`}</title></circle>;
              })}
            </g>)}
          </svg>
        </div>
      </figure>;
    })}
    {display ? <details className="gcv-values">
      <summary>{t('readings')}</summary>
      <SeriesTable card={card} win={win} input={input} t={t} />
    </details> : <>
      <SeriesTable card={card} win={win} input={input} change={change} t={t} />
      <div className="gcd-chart-footer">
        <span className="gcd-muted">{t('data_chartKeys')}</span>
        <button type="button" className="gc-text-button" onClick={() => exportSeries(win, `${card.id}-trend.csv`, t)}><IconDownload size={14} />{t('data_exportCsv')}</button>
      </div>
    </>}
  </div>;
}

// ---- Bars ----

function Bars({ card, input, change, t }) {
  const win = chartControls(card, input, change);
  const { points, setChart } = win;
  const series = win.shown[0];
  const values = points.map(point => point.value);
  const lo = Math.min(0, ...values), hi = Math.max(0, ...values);
  const SLOT = 128, H = 264, PAD = { l: 52, r: 16, t: 24, b: 64 };
  const W = Math.max(600, PAD.l + PAD.r + points.length * SLOT);
  const y = value => PAD.t + (1 - position(value, lo, hi)) * (H - PAD.t - PAD.b);
  const barWidth = Math.min(72, SLOT * 0.55);
  const selectedPoint = points.find(point => input.selected.includes(point.id));
  return <div className="gcd-chart">
    <div className="gcd-chart-controls">
      <div className="gcd-segment" role="group" aria-label={t('data_metric')}>
        {card.series.map(entry => <button key={entry.id} type="button" data-active={entry.id === series.id} aria-pressed={entry.id === series.id} onClick={() => setChart({ series: [entry.id] })}>{entry.label}</button>)}
      </div>
      {win.labels.length > 1 && <div className="gcd-chart-ranges">
        <label className="gcd-range">{t('data_from')}<select value={win.from} onChange={event => setChart({ from: Number(event.target.value) })}>{win.labels.map((point, index) => <option key={point.id} value={index}>{point.label}</option>)}</select></label>
        <label className="gcd-range">{t('data_to')}<select value={win.to} onChange={event => setChart({ to: Number(event.target.value) })}>{win.labels.map((point, index) => <option key={point.id} value={index}>{point.label}</option>)}</select></label>
      </div>}
    </div>
    {win.inverted && <p role="alert" className="gc-error">{t('data_rangeInvalid')}</p>}
    {!win.inverted && <figure className="gcd-figure">
      <div className="gcd-figure-head">
        <figcaption className="gcd-muted">{unitLabel(series.label, series.unit)}</figcaption>
        {selectedPoint && <div className="gcd-readout-pill"><strong>{selectedPoint.label}</strong><span>{raw(selectedPoint.value)}{series.unit}</span></div>}
      </div>
      <div className="gcd-chart-scroll" tabIndex={0} role="region" aria-label={`${card.title} · ${series.label}`}>
        <svg viewBox={`0 0 ${W} ${H}`} style={{ minWidth: W }} role="img" aria-label={`${card.title} · ${series.label}`}>
          {(hi === lo ? [lo] : [lo, lo / 2 + hi / 2, hi]).map((value, index) => <g key={index}><line x1={PAD.l} x2={W - PAD.r} y1={y(value)} y2={y(value)} className="gcd-grid" /><text x={PAD.l - 8} y={y(value) + 4} textAnchor="end" className="gcd-tick">{fmt(value)}</text></g>)}
          <line x1={PAD.l} x2={PAD.l} y1={PAD.t} y2={H - PAD.b} className="gcd-axis" />
          <line x1={PAD.l} x2={W - PAD.r} y1={y(0)} y2={y(0)} className="gcd-zero" />
          {points.map((point, index) => {
            const cx = PAD.l + SLOT * index + SLOT / 2;
            const top = y(Math.max(0, point.value)), bottom = y(Math.min(0, point.value));
            const selected = input.selected.includes(point.id);
            return <g key={point.id} data-selected={selected} className="gcd-bar-group" onClick={() => change({ ...input, selected: [point.id] })}>
              <rect x={cx - barWidth / 2} y={top} width={barWidth} height={bottom - top} />
              <text x={cx} y={point.value >= 0 ? top - 8 : bottom + 18} textAnchor="middle" className="gcd-bar-value">{raw(point.value)}</text>
              <text x={cx} y={H - 12} textAnchor="middle" className="gcd-tick">{point.label}</text>
              <title>{`${point.label}: ${raw(point.value)} ${series.unit}`}</title>
            </g>;
          })}
        </svg>
      </div>
    </figure>}
    <SeriesTable card={card} win={win} input={input} change={change} t={t} shown={card.series} />
    <div className="gcd-chart-footer">
      <span className="gcd-muted">{t('data_selectedCount').replace('{count}', String(input.selected.length))}</span>
      <button type="button" className="gc-text-button" onClick={() => exportSeries(win, `${card.id}-bars.csv`, t, card.series)}><IconDownload size={14} />{t('data_exportCsv')}</button>
    </div>
  </div>;
}

// ---- Table ----

function Table({ card, input, change, t }) {
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState(null);
  const needle = query.trim().toLowerCase();
  const visible = useMemo(() => {
    let rows = card.rows;
    if (needle) rows = rows.filter(row => card.columns.some(column => cellText(row.cells[column.id], t).toLowerCase().includes(needle)));
    if (sort) {
      const column = card.columns.find(entry => entry.id === sort.id);
      rows = [...rows].sort((a, b) => {
        const left = a.cells[sort.id], right = b.cells[sort.id];
        if (column?.type === 'number') return ((typeof left === 'number' ? left : -Infinity) - (typeof right === 'number' ? right : -Infinity)) * (sort.dir === 'asc' ? 1 : -1);
        return cellText(left, t).localeCompare(cellText(right, t)) * (sort.dir === 'asc' ? 1 : -1);
      });
    }
    return rows;
  }, [card, needle, sort, t]);
  const selected = new Set(input.selected);
  const visibleIds = visible.map(row => row.id);
  const allVisibleSelected = visibleIds.length > 0 && visibleIds.every(id => selected.has(id));
  function toggleRow(id) {
    change({ ...input, selected: selected.has(id) ? input.selected.filter(key => key !== id) : [...input.selected, id] });
  }
  function toggleVisible() {
    const next = new Set(input.selected);
    for (const id of visibleIds) allVisibleSelected ? next.delete(id) : next.add(id);
    change({ ...input, selected: [...next] });
  }
  function cycleSort(id) {
    setSort(previous => previous?.id !== id ? { id, dir: 'asc' } : previous.dir === 'asc' ? { id, dir: 'desc' } : null);
  }
  function exportCsv() {
    downloadText(`${card.id}-table.csv`, csvText(card.columns, visible));
  }
  return <div className="gcd-table">
    {change && <>
      <div className="gcd-table-controls">
        <div className="gcd-search-wrap">
          <IconSearch size={14} className="gcd-search-icon" />
          <input type="search" value={query} placeholder={t('data_filterPlaceholder')} aria-label={t('data_filterRows')} onChange={event => setQuery(event.target.value)} onKeyDown={event => { if (event.key === 'Enter') event.preventDefault(); }} />
        </div>
        <button type="button" className="gc-text-button" onClick={exportCsv}><IconDownload size={14} />{t('data_exportCsv')}</button>
      </div>
      <p className="gcd-muted gcd-num">{fill(t('data_tableCounts'), { total: card.rows.length, visible: visible.length, selected: input.selected.length })}</p>
    </>}
    <div className="gc-table-scroll" tabIndex={0} role="region" aria-label={card.title}>
      <table className="gcd-data-table">
        <thead><tr>
          {change && <th scope="col" className="gcd-check-col"><input type="checkbox" checked={allVisibleSelected} disabled={!visibleIds.length} aria-label={t('data_selectVisible')} onChange={toggleVisible} /></th>}
          {card.columns.map(column => <th key={column.id} scope="col" aria-sort={sort?.id === column.id ? sort.dir === 'asc' ? 'ascending' : 'descending' : 'none'}>
            <button type="button" className="gcd-sort" onClick={() => cycleSort(column.id)}>{column.label}<span aria-hidden="true">{sort?.id === column.id ? sort.dir === 'asc' ? ' ↑' : ' ↓' : ''}</span><span className="gcd-sr-only">{t(sort?.id !== column.id ? 'data_sortAsc' : sort.dir === 'asc' ? 'data_sortDesc' : 'data_sortNone')}</span></button>
          </th>)}
        </tr></thead>
        <tbody>{visible.map(row => <tr key={row.id} data-selected={selected.has(row.id)}>
          {change && <td className="gcd-check-col"><input type="checkbox" checked={selected.has(row.id)} aria-label={`${t('data_selectRow')} ${row.id}`} onChange={() => toggleRow(row.id)} /></td>}
          {card.columns.map(column => <td key={column.id} className={column.type === 'number' ? 'gcd-num' : undefined}>{cellText(row.cells[column.id], t)}</td>)}
        </tr>)}</tbody>
      </table>
      {!visible.length && <p className="gcd-muted">{t('data_emptyRows')}</p>}
    </div>
  </div>;
}

const bodies = { Tradeoff, Checklist, Progress, Results, Trend, Bars, Table };

export function DataCard({ card, input, change, t, activity, openFile }) {
  const Body = bodies[card?.kind];
  if (!Body) return null;
  return <Body card={card} input={input} change={change} t={t} activity={activity} openFile={openFile} />;
}

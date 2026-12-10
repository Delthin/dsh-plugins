import React, { useMemo, useState } from 'react';
import { weightedScores, effectiveTasks, taskLeaves, toggleTask, checklistProgress, stageProgress, csvText } from '../cards/helpers.js';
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
  const balance = pair ? Math.round(weights[pair[0].id] / (total || 1) * 100) : 0;
  const setBalance = value => change({ ...input, weights: { ...weights, [pair[0].id]: value, [pair[1].id]: 100 - value } });
  return <div className="gcd-tradeoff">
    {pair ? <div className="gcd-balance">
      <span className="gcd-balance-end">{pair[0].label}</span>
      <div className="gcd-balance-track">
        <input type="range" min="0" max="100" step="1" value={balance} style={{ '--gc-range-pct': `${balance}%` }} aria-label={`${t('data_weight')} ${pair[0].label} / ${pair[1].label}`} onChange={event => setBalance(Number(event.target.value))} />
        <div className="gcd-balance-readout"><span className="gcd-num">{pair[0].label} {balance}%</span><span className="gcd-num">{pair[1].label} {total > 0 ? 100 - balance : 0}%</span></div>
      </div>
      <span className="gcd-balance-end">{pair[1].label}</span>
    </div> : <div className="gcd-sliders">{card.criteria.map(criterion => <label key={criterion.id} className="gcd-slider">
      <span className="gcd-slider-head"><span>{criterion.label}</span><span className="gcd-num">{raw(weights[criterion.id])}{total > 0 && <span className="gcd-muted"> · {t('data_normalizedWeight')} {fmt(weights[criterion.id] / total * 100)}%</span>}</span></span>
      <input type="range" min="0" max="100" step="1" value={weights[criterion.id]} style={{ '--gc-range-pct': `${weights[criterion.id]}%` }} aria-label={`${t('data_weight')} ${criterion.label}`} onChange={event => setWeight(criterion.id, Number(event.target.value))} />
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
            <td className="gcd-num">{raw(weights[criterion.id])}{total > 0 && ` (${fmt(weights[criterion.id] / total * 100)}%)`}</td>
            {card.items.map(item => {
              const normalized = (item.metrics[criterion.id] - criterion.min) / (criterion.max - criterion.min);
              const directed = criterion.direction === 'higher' ? normalized : 1 - normalized;
              return <td key={item.id} className="gcd-num">{fmt(directed * 100)} × {total > 0 ? fmt(weights[criterion.id] / total * 100) + '%' : '—'}</td>;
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
          <label><input type="checkbox" checked={selected.has(row.id)} aria-label={`${t('data_selectRow')} ${row.title}`} onChange={() => toggle(row.id)} /><span>{row.title}</span></label>
          <span className="gcd-status" data-status={row.resolved}>{statusIcon(row.resolved)}{t('data_status' + row.resolved[0].toUpperCase() + row.resolved.slice(1))}</span>
          {(row.detail || call) && <button type="button" className="gc-icon" aria-expanded={open} aria-label={`${t(open ? 'collapse' : 'expand')} ${row.title}`} onClick={() => setExpanded({ ...expanded, [row.id]: !open })}>
            <span className="gc-chevron" data-open={open}><IconChevronDown size={15} /></span>
          </button>}
        </div>
        {open && <div className="gcd-result-detail">
          {row.detail && <p>{row.detail}</p>}
          {row.callId && <p className="gcd-muted">{call ? `${call.name} · ${t(callStatusKey[call.status])}` : t('data_callWaiting')}{row.status && call?.status === 'success' && ` · ${t('data_businessStatus')}: ${t('data_status' + row.status[0].toUpperCase() + row.status.slice(1))}`}</p>}
          {call?.detail && <pre className="gcd-call-detail">{call.detail}</pre>}
        </div>}
      </div>;
    })}</div>
    <p className="gcd-muted gcd-result-foot">{t('data_selectedCount').replace('{count}', String(input.selected.length))} · {t('data_resultHint')}</p>
  </div>;
}

// ---- shared chart helpers ----

function chartWindow(card, input) {
  const length = card.series[0]?.points.length ?? 0;
  const series = (input.chart?.series ?? []).filter(id => card.series.some(entry => entry.id === id));
  const from = Math.max(0, Math.min(input.chart?.from ?? 0, length - 1));
  const to = Math.max(0, Math.min(input.chart?.to ?? length - 1, length - 1));
  return { series: series.length ? series : card.series.map(entry => entry.id), from, to, length, inverted: from > to };
}

function SeriesTable({ card, win, input, change, t, seriesIds }) {
  const shown = card.series.filter(series => seriesIds.includes(series.id));
  const points = win.inverted ? [] : (shown[0] ?? card.series[0]).points.slice(win.from, win.to + 1);
  return <div className="gc-table-scroll" tabIndex={0} role="region" aria-label={card.title}>
    <table className="gcd-series-table">
      <thead><tr><th scope="col">{t('data_point')}</th>{shown.map(series => <th key={series.id} scope="col">{unitLabel(series.label, series.unit)}</th>)}</tr></thead>
      <tbody>{points.map(point => <tr key={point.id} data-selected={input.selected.includes(point.id)}>
        <th scope="row"><button type="button" className="gcd-row-button" aria-pressed={input.selected.includes(point.id)} onClick={() => change({ ...input, selected: [point.id] })}>{point.label}</button></th>
        {shown.map(series => <td key={series.id} className="gcd-num">{raw(series.points.find(entry => entry.id === point.id)?.value)}</td>)}
      </tr>)}</tbody>
    </table>
  </div>;
}

function exportSeries(card, win, seriesIds, filename, t) {
  const shown = card.series.filter(series => seriesIds.includes(series.id));
  const columns = [{ id: 'point', label: t('data_point') }, ...shown.map(series => ({ id: series.id, label: unitLabel(series.label, series.unit) }))];
  const rows = (win.inverted ? [] : (shown[0] ?? card.series[0]).points.slice(win.from, win.to + 1)).map(point => ({ cells: { point: point.label, ...Object.fromEntries(shown.map(series => [series.id, series.points.find(entry => entry.id === point.id)?.value])) } }));
  downloadText(filename, csvText(columns, rows));
}

// ---- Trend ----

function Trend({ card, input, change, t }) {
  const win = chartWindow(card, input);
  const seriesColors = new Map(card.series.map((series, index) => [series.id, index % 4]));
  const units = [...new Set(card.series.filter(series => win.series.includes(series.id)).map(series => series.unit))];
  const groups = units.map(unit => card.series.filter(series => win.series.includes(series.id) && series.unit === unit));
  const points = card.series[0].points.slice(win.from, win.to + 1);
  const selectedIndex = points.findIndex(point => input.selected.includes(point.id));
  const selectedPoint = selectedIndex >= 0 ? points[selectedIndex] : null;
  const setChart = patch => change({ ...input, chart: { series: win.series, from: win.from, to: win.to, ...patch } });
  const move = delta => {
    const base = selectedIndex >= 0 ? selectedIndex + delta : delta > 0 ? 0 : points.length - 1;
    const next = Math.max(0, Math.min(points.length - 1, base));
    change({ ...input, selected: [points[next].id] });
  };
  const W = 600, H = 224, PAD = { l: 46, r: 22, t: 18, b: 30 };
  const x = index => points.length === 1 ? (PAD.l + W - PAD.r) / 2 : PAD.l + index / (points.length - 1) * (W - PAD.l - PAD.r);
  const tickStep = Math.max(1, Math.ceil(points.length / 8));
  const tickIndexes = points.map((_, index) => index).filter(index => index % tickStep === 0 || index === points.length - 1);
  return <div className="gcd-chart">
    <div className="gcd-chart-controls">
      <div className="gcd-chart-series-checks">
        {card.series.map((series, index) => <label key={series.id} className="gc-toggle">
          <input type="checkbox" checked={win.series.includes(series.id)} disabled={win.series.length === 1 && win.series.includes(series.id)} onChange={event => setChart({ series: event.target.checked ? [...win.series, series.id] : win.series.filter(id => id !== series.id) })} />
          <span className="gcd-series-swatch" data-series={index % 4} aria-hidden="true" />
          <span>{series.label}</span>
        </label>)}
      </div>
      <div className="gcd-chart-ranges">
        <label className="gcd-range">{t('data_from')}<select value={win.from} onChange={event => setChart({ from: Number(event.target.value) })}>{card.series[0].points.map((point, index) => <option key={point.id} value={index}>{point.label}</option>)}</select></label>
        <label className="gcd-range">{t('data_to')}<select value={win.to} onChange={event => setChart({ to: Number(event.target.value) })}>{card.series[0].points.map((point, index) => <option key={point.id} value={index}>{point.label}</option>)}</select></label>
      </div>
    </div>
    {win.inverted && <p role="alert" className="gc-error">{t('data_rangeInvalid')}</p>}
    {!win.inverted && groups.map(group => {
      const values = group.flatMap(series => series.points.slice(win.from, win.to + 1).map(point => point.value));
      const lo = Math.min(...values), hi = Math.max(...values);
      const span = hi - lo || 1;
      const y = value => PAD.t + (1 - (value - lo) / span) * (H - PAD.t - PAD.b);
      return <figure key={group[0].unit} className="gcd-figure">
        <div className="gcd-figure-head">
          <figcaption className="gcd-muted">{unitLabel(group.map(series => series.label).join(' · '), group[0].unit)}</figcaption>
          {selectedPoint && <div className="gcd-readout-pill">
            <strong>{selectedPoint.label}</strong>
            {group.map(series => <span key={series.id}>{series.label} {raw(series.points.find(p => p.id === selectedPoint.id)?.value)}{series.unit}</span>)}
          </div>}
        </div>
        <div className="gcd-chart-scroll" tabIndex={0} role="region" aria-label={`${card.title} · ${group[0].unit}`}>
          <svg viewBox={`0 0 ${W} ${H}`} style={{ minWidth: W }} role="img" tabIndex={0} aria-label={`${card.title} · ${group[0].unit} · ${t('data_chartKeys')}`} onKeyDown={event => { if (event.key === 'ArrowLeft') { event.preventDefault(); move(-1); } if (event.key === 'ArrowRight') { event.preventDefault(); move(1); } }}>
            {[0, 0.5, 1].map(fraction => { const value = lo + fraction * span; return <g key={fraction}><line x1={PAD.l} x2={W - PAD.r} y1={y(value)} y2={y(value)} className={fraction === 0 ? 'gcd-axis' : 'gcd-grid'} /><text x={PAD.l - 8} y={y(value) + 4} textAnchor="end" className="gcd-tick">{fmt(value)}</text></g>; })}
            <line x1={PAD.l} x2={PAD.l} y1={PAD.t} y2={H - PAD.b} className="gcd-axis" />
            {tickIndexes.map(index => <text key={points[index].id} x={x(index)} y={H - 8} textAnchor={index === 0 ? 'start' : index === points.length - 1 ? 'end' : 'middle'} className="gcd-tick"><title>{points[index].label}</title>{Array.from(points[index].label).length > 5 ? Array.from(points[index].label).slice(0, 4).join('') + '…' : points[index].label}</text>)}
            {selectedIndex >= 0 && <line x1={x(selectedIndex)} x2={x(selectedIndex)} y1={PAD.t} y2={H - PAD.b} className="gcd-cursor" />}
            {group.map(series => <g key={series.id} className="gcd-series" data-series={seriesColors.get(series.id)}>
              <polyline fill="none" points={series.points.slice(win.from, win.to + 1).map((point, index) => `${x(index)},${y(point.value)}`).join(' ')} />
              {series.points.slice(win.from, win.to + 1).map((point, index) => {
                const isSelected = input.selected.includes(point.id);
                return <circle key={point.id} cx={x(index)} cy={y(point.value)} r={isSelected ? 5 : 3.5} data-selected={isSelected} onClick={() => change({ ...input, selected: [point.id] })}><title>{`${series.label} · ${point.label}: ${raw(point.value)} ${series.unit}`}</title></circle>;
              })}
            </g>)}
          </svg>
        </div>
      </figure>;
    })}
    <SeriesTable card={card} win={win} input={input} change={change} t={t} seriesIds={win.series} />
    <div className="gcd-chart-footer">
      <span className="gcd-muted">{t('data_chartKeys')}</span>
      <button type="button" className="gc-text-button" onClick={() => exportSeries(card, win, win.series, `${card.id}-trend.csv`, t)}><IconDownload size={14} />{t('data_exportCsv')}</button>
    </div>
  </div>;
}

// ---- Bars ----

function Bars({ card, input, change, t }) {
  const win = chartWindow(card, input);
  const activeId = win.series[0] ?? card.series[0].id;
  const series = card.series.find(entry => entry.id === activeId) ?? card.series[0];
  const points = series.points.slice(win.from, win.to + 1);
  const values = points.map(point => point.value);
  const lo = Math.min(0, ...values), hi = Math.max(0, ...values);
  const span = hi - lo || 1;
  const SLOT = 128, H = 264, PAD = { l: 52, r: 16, t: 24, b: 64 };
  const W = Math.max(600, PAD.l + PAD.r + points.length * SLOT);
  const y = value => PAD.t + (1 - (value - lo) / span) * (H - PAD.t - PAD.b);
  const barWidth = Math.min(72, SLOT * 0.55);
  const selectedPoint = points.find(point => input.selected.includes(point.id));
  const setChart = patch => change({ ...input, chart: { series: win.series, from: win.from, to: win.to, ...patch } });
  return <div className="gcd-chart">
    <div className="gcd-chart-controls">
      <div className="gcd-segment" role="group" aria-label={t('data_metric')}>
        {card.series.map(entry => <button key={entry.id} type="button" data-active={entry.id === series.id} aria-pressed={entry.id === series.id} onClick={() => setChart({ series: [entry.id] })}>{entry.label}</button>)}
      </div>
      {card.series[0].points.length > 1 && <div className="gcd-chart-ranges">
        <label className="gcd-range">{t('data_from')}<select value={win.from} onChange={event => setChart({ from: Number(event.target.value) })}>{card.series[0].points.map((point, index) => <option key={point.id} value={index}>{point.label}</option>)}</select></label>
        <label className="gcd-range">{t('data_to')}<select value={win.to} onChange={event => setChart({ to: Number(event.target.value) })}>{card.series[0].points.map((point, index) => <option key={point.id} value={index}>{point.label}</option>)}</select></label>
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
          {[0, 0.5, 1].map(fraction => { const value = lo + fraction * span; return <g key={fraction}><line x1={PAD.l} x2={W - PAD.r} y1={y(value)} y2={y(value)} className="gcd-grid" /><text x={PAD.l - 8} y={y(value) + 4} textAnchor="end" className="gcd-tick">{fmt(value)}</text></g>; })}
          <line x1={PAD.l} x2={PAD.l} y1={PAD.t} y2={H - PAD.b} className="gcd-axis" />
          <line x1={PAD.l} x2={W - PAD.r} y1={y(0)} y2={y(0)} className="gcd-zero" />
          {points.map((point, index) => {
            const cx = PAD.l + SLOT * index + SLOT / 2;
            const top = y(Math.max(0, point.value)), bottom = y(Math.min(0, point.value));
            const selected = input.selected.includes(point.id);
            return <g key={point.id} data-selected={selected} className="gcd-bar-group" onClick={() => change({ ...input, selected: [point.id] })}>
              <rect x={cx - barWidth / 2} y={top} width={barWidth} height={Math.max(bottom - top, 1)} />
              <text x={cx} y={point.value >= 0 ? top - 8 : bottom + 18} textAnchor="middle" className="gcd-bar-value">{raw(point.value)}</text>
              <text x={cx} y={H - 12} textAnchor="middle" className="gcd-tick">{point.label}</text>
              <title>{`${point.label}: ${raw(point.value)} ${series.unit}`}</title>
            </g>;
          })}
        </svg>
      </div>
    </figure>}
    <SeriesTable card={card} win={win} input={input} change={change} t={t} seriesIds={card.series.map(entry => entry.id)} />
    <div className="gcd-chart-footer">
      <span className="gcd-muted">{t('data_selectedCount').replace('{count}', String(input.selected.length))}</span>
      <button type="button" className="gc-text-button" onClick={() => exportSeries(card, win, card.series.map(entry => entry.id), `${card.id}-bars.csv`, t)}><IconDownload size={14} />{t('data_exportCsv')}</button>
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
    <div className="gcd-table-controls">
      <div className="gcd-search-wrap">
        <IconSearch size={14} className="gcd-search-icon" />
        <input type="search" value={query} placeholder={t('data_filterPlaceholder')} aria-label={t('data_filterRows')} onChange={event => setQuery(event.target.value)} onKeyDown={event => { if (event.key === 'Enter') event.preventDefault(); }} />
      </div>
      <button type="button" className="gc-text-button" onClick={exportCsv}><IconDownload size={14} />{t('data_exportCsv')}</button>
    </div>
    <p className="gcd-muted gcd-num">{fill(t('data_tableCounts'), { total: card.rows.length, visible: visible.length, selected: input.selected.length })}</p>
    <div className="gc-table-scroll" tabIndex={0} role="region" aria-label={card.title}>
      <table className="gcd-data-table">
        <thead><tr>
          <th scope="col" className="gcd-check-col"><input type="checkbox" checked={allVisibleSelected} disabled={!visibleIds.length} aria-label={t('data_selectVisible')} onChange={toggleVisible} /></th>
          {card.columns.map(column => <th key={column.id} scope="col" aria-sort={sort?.id === column.id ? sort.dir === 'asc' ? 'ascending' : 'descending' : 'none'}>
            <button type="button" className="gcd-sort" onClick={() => cycleSort(column.id)}>{column.label}<span aria-hidden="true">{sort?.id === column.id ? sort.dir === 'asc' ? ' ↑' : ' ↓' : ''}</span><span className="gcd-sr-only">{t(sort?.id !== column.id ? 'data_sortAsc' : sort.dir === 'asc' ? 'data_sortDesc' : 'data_sortNone')}</span></button>
          </th>)}
        </tr></thead>
        <tbody>{visible.map(row => <tr key={row.id} data-selected={selected.has(row.id)}>
          <td className="gcd-check-col"><input type="checkbox" checked={selected.has(row.id)} aria-label={`${t('data_selectRow')} ${row.id}`} onChange={() => toggleRow(row.id)} /></td>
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

import React, { useState } from 'react';
import { clock, minutes, position, shareLabel } from '../cards/shared.js';
import { weightedScores } from '../cards/tradeoff.js';
import { scoreFormat } from '../cards/submission-common.js';
import { ContentCard } from './content-cards.jsx';
import { DataCard, progressSummary } from './data-cards.jsx';
import css from './display-cards.css';

export const displayCss = css;

function Summary({ card }) {
  return <div className="gcv-summary">
    <p className="gcv-lead">{card.lead}</p>
    {card.points.map(point => <div key={point.id}><strong>{point.title}</strong><p>{point.detail}</p></div>)}
  </div>;
}

function Facts({ card }) {
  return <dl className="gcv-facts">{card.facts.map(fact => <div key={fact.id}>
    <dt>{fact.label}</dt><dd>{fact.value}</dd>
  </div>)}</dl>;
}

function Metrics({ card }) {
  return <dl className="gcv-metrics">{card.metrics.map(metric => <div key={metric.id}>
    <dt>{metric.label}</dt>
    <dd><strong>{metric.value}</strong>{metric.unit && <span>{metric.unit}</span>}</dd>
    {metric.note && <dd className="gc-secondary">{metric.note}</dd>}
  </div>)}</dl>;
}

// Add the decimal values users see, including amounts written in exponential notation.
function totalText(parts) {
  const amounts = parts.map(({ value }) => {
    const [base, exponent = '0'] = String(value).split('e');
    const [whole, fraction = ''] = base.split('.');
    return { digits: BigInt(whole + fraction), places: fraction.length - Number(exponent) };
  });
  const scale = Math.max(0, ...amounts.map(amount => amount.places));
  const total = amounts.reduce((sum, amount) => sum + amount.digits * 10n ** BigInt(scale - amount.places), 0n);
  const digits = String(total).padStart(scale + 1, '0');
  if (!scale) return digits;
  const fraction = digits.slice(-scale).replace(/0+$/, '');
  return digits.slice(0, -scale) + (fraction ? `.${fraction}` : '');
}

function Breakdown({ card, t }) {
  const amount = totalText(card.parts);
  const total = Number(amount);
  const multiple = card.parts.filter(part => part.value > 0).length > 1;
  const slices = [];
  let start = 0;
  const rows = card.parts.map(({ id, label, value }, index) => {
    const share = value / total * 100;
    const color = `color-mix(in srgb, var(--gc-accent) ${100 - 76 * index / Math.max(1, card.parts.length - 1)}%, var(--gc-surface-subtle))`;
    slices.push(`${color} ${start}% ${start + share}%`);
    start += share;
    return <li key={id}><i style={{ background: color }} aria-hidden="true" />
      <span>{label}</span><strong>{value} {card.unit}</strong><span>{shareLabel(share, multiple && value > 0)}</span>
    </li>;
  });
  const caption = <div>
    <span className="gc-secondary">{t('total')} · {card.unit}</span>{' '}
    <strong>{amount}</strong>
  </div>;
  return <div className="gcv-parts">
    <div className="gcv-ring" style={{ background: `conic-gradient(${slices.join(',')})` }}>
      {amount.length <= 8 ? caption : <div />}
    </div>
    <div>
      {amount.length > 8 && caption}
      <ul>{rows}</ul>
    </div>
  </div>;
}

function Heatmap({ card, t }) {
  const values = card.rows.flatMap(row => Object.values(row.cells)).filter(value => value != null);
  const lo = Math.min(...values), hi = Math.max(...values);
  return <>
    <div className="gcv-key"><span>{t('unit')}{card.unit}</span>
      {hi > lo && <span>{lo}<i aria-hidden="true" />{hi}</span>}
      {values.length < card.rows.length * card.columns.length && <span>— {t('noReading')}</span>}
    </div>
    <div className="gc-table-scroll" tabIndex={0} role="region" aria-label={card.title}>
      <table className="gcv-heat"><thead><tr><td />{card.columns.map(col => <th key={col.id} scope="col">{col.label}</th>)}</tr></thead>
        <tbody>{card.rows.map(row => <tr key={row.id}><th scope="row">{row.label}</th>{card.columns.map(col => {
          const value = row.cells[col.id];
          const level = hi > lo ? position(value, lo, hi) : 0.5;
          return <td key={col.id} style={value == null ? undefined : { '--tint': `${4 + 34 * level}%` }}>{value ?? '—'}</td>;
        })}</tr>)}</tbody>
      </table>
    </div>
  </>;
}

function Timeline({ card }) {
  const events = card.events ?? card.entries.map(entry => ({
    ...entry, time: `${entry.start}–${clock(minutes(entry.start) + entry.duration)}`,
  }));
  return <ol className="gcv-timeline">{events.map(event => <li key={event.id}>
    <span>{event.time}</span><div><strong>{event.title}</strong>{event.detail && <p>{event.detail}</p>}</div>
  </li>)}</ol>;
}

function Photo({ url, alt, t, children }) {
  const [state, setState] = useState('loading');
  return <>
    <a href={url} target="_blank" rel="noopener noreferrer" title={t('content_viewOriginal')}>
      {state === 'error' ? <span>{alt} · {t('content_imageError')}</span> :
        <img src={url} alt={alt} loading="lazy" referrerPolicy="no-referrer"
          onLoad={children ? () => setState('ready') : undefined} onError={() => setState('error')} />}
    </a>
    {state === 'ready' && children}
  </>;
}

function Illustration({ image, t, children }) {
  return <figure className="gcv-illustration">
    <div className="gcv-picture">
      <Photo key={image.url} url={image.url} alt={image.alt} t={t}>{children}</Photo>
    </div>
    {(image.label || image.sourceUrl) && <figcaption>
      {image.label}
      {image.sourceUrl && <a href={image.sourceUrl} target="_blank" rel="noopener noreferrer">{t('content_viewSource')}</a>}
    </figcaption>}
  </figure>;
}

function Article({ card, t }) {
  return <article className="gcv-article">
    <Illustration image={card.cover} t={t} />
    <p className="gcv-lead">{card.lead}</p>
    {card.sections.map(section => <section key={section.id}>
      {section.image && <Illustration image={section.image} t={t} />}
      <div>{section.title && <h4>{section.title}</h4>}<p>{section.text}</p></div>
    </section>)}
  </article>;
}

function IllustratedSteps({ card, t }) {
  return <ol className="gcv-steps">{card.steps.map((step, index) => <li key={step.id}>
    <div><h4><span aria-hidden="true">{index + 1}.</span> {step.title}</h4><p>{step.detail}</p></div>
    <Illustration image={step.image} t={t} />
  </li>)}</ol>;
}

function AnnotatedImage({ card, t }) {
  const [active, setActive] = useState(null);
  const toggle = id => setActive(current => current === id ? null : id);
  return <div className="gcv-annotated">
    <Illustration image={card.image} t={t}>
      {card.markers.map(({ id, title, xPct, yPct }, i) => <button type="button" key={id}
        className="gcv-marker" aria-label={`${i + 1}. ${title}`} aria-pressed={active === id} onClick={() => toggle(id)}
        style={{ left: `${xPct}%`, top: `${yPct}%` }} data-below={yPct < 24}>{i + 1}</button>)}
    </Illustration>
    <ol>{card.markers.map(({ id, title, detail }, i) => <li key={id}>
      <button type="button" aria-pressed={active === id} onClick={() => toggle(id)}>
        <span>{i + 1}</span><strong>{title}</strong><span>{detail}</span>
      </button>
    </li>)}</ol>
  </div>;
}

function Media({ card, t }) {
  return <div className="gcv-media">{card.items.map(item => <article key={item.id}>
    {item.image && <Photo key={item.image} url={item.image} alt={item.imageAlt ?? item.title} t={t} />}
    <div>
      {item.title !== card.title && <strong>{item.title}</strong>}
      {item.description && <p>{item.description}</p>}
      {item.attributes && <div className="gc-secondary">{Object.values(item.attributes).join(' · ')}</div>}
    </div>
  </article>)}</div>;
}

function Bars({ card }) {
  return <div className="gcv-bars">{card.series.map(series => {
    const values = series.points.map(point => point.value);
    const low = Math.min(0, ...values), high = Math.max(0, ...values);
    const scale = value => position(value, low, high) * 100;
    return <figure key={series.id}>
      <figcaption>{series.label} · {series.unit}</figcaption>
      <ul>{series.points.map(point => <li key={point.id}>
        <span>{point.label}</span>
        <span className="gcv-track" style={{ '--zero': `${scale(0)}%` }} aria-hidden="true">
          <i style={{ left: `${scale(Math.min(0, point.value))}%`, width: `${Math.abs(scale(point.value) - scale(0))}%` }} />
        </span>
        <strong>{point.value}</strong>
      </li>)}</ul>
    </figure>;
  })}</div>;
}

function Tradeoff({ card, t }) {
  const scores = weightedScores(card);
  const total = card.criteria.reduce((sum, criterion) => sum + criterion.weight, 0);
  return <div className="gc-table-scroll" tabIndex={0} role="region" aria-label={card.title}>
    <table className="gcv-scores">
      <thead><tr><th scope="col">{t('data_metric')}</th>{card.items.map(item => <th key={item.id} scope="col">{item.title}</th>)}</tr></thead>
      <tbody>
        {card.criteria.map(c => <tr key={c.id}>
          <th scope="row">{c.label} · {t('data_weight')} {shareLabel(c.weight / total * 100, c.weight > 0 && c.weight < total)}
            <div className="gc-secondary">{c.min}–{c.max} {c.unit} · {t(c.direction === 'higher' ? 'data_higherBetter' : 'data_lowerBetter')}</div>
          </th>
          {card.items.map(item => <td key={item.id}>{item.metrics[c.id]} {c.unit}</td>)}
        </tr>)}
        {card.columns?.map(col => <tr key={col.id}><th scope="row">{col.label}</th>{card.items.map(item => <td key={item.id}>{item.attributes?.[col.id] ?? '—'}</td>)}</tr>)}
        <tr><th scope="row">{t('data_score')}</th>{scores.map(score => <td key={score.id}><strong>{scoreFormat.format(score.score)}</strong></td>)}</tr>
      </tbody>
    </table>
  </div>;
}

export function Comparison({ card, input, change, t, different }) {
  const name = React.useId();
  const columns = card.columns.filter(column => !different || new Set(card.items.map(item => item.attributes?.[column.id] ?? '')).size > 1);
  return <div className="gc-table-scroll" tabIndex={0} role="region" aria-label={card.title}>
    <table className="gc-comparison-table">
      <thead><tr>
        <th scope="col">{t('attribute')}</th>
        {card.items.map(item => <th key={item.id} scope="col" data-selected={input?.selected.includes(item.id)}>
          {change ? <label><input type="radio" name={name} checked={input?.selected.includes(item.id)} disabled={item.disabled} onChange={() => change({ ...input, selected: [item.id] })} />{item.title}</label> : item.title}
        </th>)}
      </tr></thead>
      <tbody>{columns.map(column => <tr key={column.id}>
        <th scope="row">{column.label}</th>
        {card.items.map(item => <td key={item.id} data-selected={input?.selected.includes(item.id)}>{item.attributes?.[column.id] ?? '—'}</td>)}
      </tr>)}</tbody>
    </table>
    {!columns.length && <p className="gc-secondary">{t('noDifferences')}</p>}
  </div>;
}

const views = { Summary, Facts, Metrics, Breakdown, Heatmap, Timeline, Plan: Timeline, Media, Comparison, Bars, Tradeoff, Article, IllustratedSteps, AnnotatedImage };

export function DisplayCard({ card, activity, t, openFile }) {
  // A cursor is local to this view. It never becomes a draft or a submitted selection.
  const [cursor, setCursor] = useState({ selected: [] });
  const Body = views[card.kind];
  const current = card.nodes && !card.nodes.some(node => node.id === cursor.selected[0])
    ? { selected: [card.nodes[0].id] } : cursor;
  return <section className="gc-card gcv" data-gen-card={card.id} aria-label={card.title}>
    <header>
      <div className="gc-heading">
        <h3>{card.title}</h3>
        {card.kind === 'Progress' && <span className="gc-heading-count">{progressSummary(card, activity, t)}</span>}
      </div>
      {card.description && <p>{card.description}</p>}
    </header>
    {Body ? <Body key={card.image?.url} card={card} t={t} /> : <>
      <DataCard card={card} t={t} activity={activity} input={current} change={card.kind === 'Trend' ? setCursor : undefined} />
      <ContentCard card={card} t={t} openFile={openFile} input={current} change={card.nodes ? setCursor : undefined} />
    </>}
  </section>;
}

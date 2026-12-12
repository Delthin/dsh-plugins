import { z } from 'zod';
import { id, label, unique } from './shared.js';
import { bullet, withUnit } from './submission-common.js';

const point = z.strictObject({ id, label, value: z.number().finite() });
const seriesItem = z.strictObject({ id, label, unit: label, points: z.array(point).min(1).max(200).refine(unique, 'Duplicate ID') });
export const seriesArray = z.array(seriesItem).min(1).max(8).refine(unique, 'Duplicate ID');

// Series share point IDs and ordering; cross-series alignment cannot be expressed in JSON Schema.
export function refineOrderedPoints(card, ctx) {
  if (card.series.length < 2) return;
  const points = card.series[0].points.map(point => point.id).join('\n');
  card.series.forEach((series, seriesIndex) => {
    if (!points || series.points.map(point => point.id).join('\n') !== points) ctx.addIssue({ code: 'custom', message: `Series ${series.id} must share ordered point IDs`, path: ['series', seriesIndex, 'points'] });
  });
}

export const chartInputShape = {
  chart: z.strictObject({ series: z.array(id).max(8), from: z.number().int().min(0).max(199), to: z.number().int().min(0).max(199) }).optional(),
};

export const chartSelection = card => (card.series?.[0]?.points ?? []).map(point => ({ ...point, title: point.label }));

export const chartDefaults = card => ({ chart: { series: card.series.map(series => series.id), from: 0, to: card.series[0].points.length - 1 } });

// The first visible series supplies the category labels for the plot, range, CSV and submission.
export function chartWindow(card, input) {
  const source = input.chart ?? chartDefaults(card).chart;
  const included = card.series.filter(series => source.series.includes(series.id));
  const shown = included.length ? included : card.series;
  const labels = shown[0].points;
  const from = Math.min(source.from, labels.length - 1);
  const to = Math.min(source.to, labels.length - 1);
  return { shown, labels, from, to, inverted: from > to, points: labels.slice(from, to + 1) };
}

export function mergeChart(card, input) {
  if (!input.chart) return { input };
  const { from, to, shown, points } = chartWindow(card, input);
  const chart = { series: shown.map(series => series.id), from, to };
  const selected = input.selected.filter(id => points.some(point => point.id === id));
  return { input: { ...input, chart, selected } };
}

export function validateChart(card, input) {
  const { chart } = input;
  if (!chart) return {};
  if (chart.from > chart.to || chart.to >= card.series[0].points.length || !chart.series.length || chart.series.some(id => !card.series.some(series => series.id === id))) return { chart: 'invalidInput' };
  const { points } = chartWindow(card, input);
  return input.selected.some(id => !points.some(point => point.id === id)) ? { selection: 'invalidSelection' } : {};
}

function chartContext(card, input) {
  const { shown, points, from } = chartWindow(card, input);
  const rows = points.map((point, index) => ({
    id: point.id, label: point.label,
    values: Object.fromEntries(shown.map(series => [series.id, series.points[from + index].value])),
  }));
  return {
    series: shown.map(({ id, label, unit }) => ({ id, label, unit })),
    from: points[0]?.label ?? null,
    to: points.at(-1)?.label ?? null,
    points: rows,
    selectedPoints: rows.filter(point => input.selected.includes(point.id)),
  };
}

export function describeChart(card, input, ctx) {
  const { zh, message, colon, aside, fields } = ctx;
  const chart = chartContext(card, input);
  const series = chart.series.map(({ label, unit }) => label + aside(unit)).join(' · ');
  const lines = [
    bullet((zh ? '显示范围：' : 'Displayed range: ') + `${chart.from} → ${chart.to}`),
    bullet((zh ? '显示系列：' : 'Displayed series: ') + series),
  ];
  const pointLine = point => bullet(point.label + colon + chart.series.map(({ id, label, unit }) =>
    label + colon + withUnit(point.values[id], unit, zh)).join(' · '));
  if (chart.selectedPoints.length) lines.push('', zh ? '选中的数据点：' : 'Selected points:', ...chart.selectedPoints.map(pointLine));
  const shortened = chart.points.length > 12;
  const visible = shortened ? chart.points.filter((point, index) =>
    index === 0 || index === chart.points.length - 1 || input.selected.includes(point.id)) : chart.points;
  lines.push('', zh ? '范围内的数据：' : 'Points in range:', ...visible.map(pointLine));
  if (shortened) lines.push('', zh
    ? `范围内共有 ${chart.points.length} 个数据点，这里只列出了首尾和选中点。`
    : `There are ${chart.points.length} points in this range; only the endpoints and selected points are shown above.`);
  if (fields.length) lines.push('');
  return message(zh ? '我想分析这些数据：' : 'I’d like to analyze this data:', lines,
    zh ? '请结合这些数据继续分析。' : 'Please analyze based on this data.');
}

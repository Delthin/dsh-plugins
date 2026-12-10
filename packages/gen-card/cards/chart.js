import { z } from 'zod';
import { id, label, unique } from './shared.js';
import { bullet, withUnit } from './submission-common.js';

const point = z.strictObject({ id, label, value: z.number().finite() });
const seriesItem = z.strictObject({ id, label, unit: label, points: z.array(point).min(1).max(200).refine(unique, 'Duplicate ID') });
export const seriesArray = z.array(seriesItem).min(1).max(8).refine(unique, 'Duplicate ID');

// Series share point IDs and ordering; cross-series alignment cannot be expressed in JSON Schema.
export function refineOrderedPoints(card, ctx) {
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

export function mergeChart(card, input) {
  if (!input.chart) return { input };
  const length = card.series[0].points.length;
  const selected = input.chart?.series.filter(id => card.series.some(series => series.id === id));
  const chart = { series: selected?.length ? selected : card.series.map(series => series.id), from: Math.min(input.chart?.from ?? 0, length - 1), to: Math.min(input.chart?.to ?? length - 1, length - 1) };
  return { input: { ...input, chart } };
}

export function validateChart(card, input) {
  if (input.chart && (input.chart.from > input.chart.to || input.chart.to >= card.series[0].points.length || !input.chart.series.length || input.chart.series.some(id => !card.series.some(series => series.id === id)))) return { chart: 'invalidInput' };
  return {};
}

// Series share point IDs and ordering, but the first shown series supplies the labels.
function chartContext(card, input) {
  const chosen = (input.chart?.series ?? []).filter(id => card.series.some(series => series.id === id));
  const ids = chosen.length ? chosen : card.series.map(series => series.id);
  const shown = card.series.filter(series => ids.includes(series.id));
  const activePoints = shown[0].points;
  const length = activePoints.length;
  const from = Math.max(0, Math.min(input.chart?.from ?? 0, length - 1));
  const to = Math.max(0, Math.min(input.chart?.to ?? length - 1, length - 1));
  const points = activePoints.slice(from, to + 1);
  const values = id => Object.fromEntries(shown.map(series => [series.id, series.points.find(point => point.id === id)?.value ?? null]));
  return {
    series: shown.map(({ id, label, unit }) => ({ id, label, unit })),
    from: points[0]?.label ?? null,
    to: points[points.length - 1]?.label ?? null,
    points: points.map(point => ({ id: point.id, label: point.label, values: values(point.id) })),
    selectedPoints: input.selected.map(id => ({ id, label: activePoints.find(point => point.id === id)?.label ?? null, values: values(id) })),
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

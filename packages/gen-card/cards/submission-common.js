// Shared language detection and text-formatting rules used by every definition's describe.
// The context keeps the original field names from service.js so each kind's branch moves verbatim.
// This module must stay free of registry/core imports.

const genericSubmitLabels = new Set(['提交', '确认', '确认选择', '继续', '确定', 'submit', 'confirm', 'choose', 'continue', 'ok']);
export const scoreFormat = new Intl.NumberFormat('en-US', { maximumSignificantDigits: 6, useGrouping: false });

function hasChineseText(card, input) {
  const details = [
    ...(card.items ?? []), ...(card.fields ?? []), ...(card.columns ?? []), ...(card.criteria ?? []),
    ...(card.tasks ?? []), ...(card.claims ?? []), ...(card.sources ?? []), ...(card.stages ?? []),
    ...(card.rows ?? []), ...(card.series ?? []), ...(card.nodes ?? []), ...(card.entries ?? []),
    ...input.entries, ...(input.addedTasks ?? []), card.beforeImage, card.afterImage,
  ];
  const text = [
    card.title, card.description, card.submitLabel, card.target, card.impact,
    ...Object.values(input.values),
    ...(input.annotations ?? []).flatMap(({ quote, text, replies }) => [quote, text, ...replies]),
  ];
  for (const detail of details) {
    if (!detail) continue;
    text.push(detail.title, detail.label, detail.description, detail.detail, detail.unit, detail.alt,
      detail.author, detail.locator, detail.quote, detail.relevance, ...(detail.options ?? []),
      ...Object.values(detail.attributes ?? {}), ...Object.values(detail.cells ?? {}),
      ...(detail.points ?? []).map(point => point.label));
  }
  return text.some(value => typeof value === 'string' && /[\u3400-\u9fff]/.test(value));
}

export const indentLines = (text, spaces = '  ') => text.replace(/\r\n|\r|\n/g, '\n' + spaces);
export const bullet = text => '- ' + indentLines(text);
export function scalarText(value, zh) {
  if (typeof value !== 'boolean') return String(value);
  return zh ? (value ? '是' : '否') : (value ? 'Yes' : 'No');
}

function formatFilledFields(card, input, zh) {
  const lines = [];
  for (const field of card.fields ?? []) {
    if (!Object.hasOwn(input.values, field.id)) continue;
    const value = input.values[field.id];
    if (value === undefined || typeof value === 'string' && !value.trim()) continue;
    lines.push(bullet(field.label + (zh ? '：' : ': ') + scalarText(value, zh)));
  }
  return lines;
}

export function attributeSummary(attributes, columns, zh) {
  if (!attributes) return '';
  const colon = zh ? '：' : ': ';
  if (columns?.length) {
    return columns.flatMap(({ id, label }) => attributes[id]?.trim() ? [label + colon + attributes[id]] : []).join(' · ');
  }
  return Object.entries(attributes).filter(([, value]) => value.trim()).map(([key, value]) => {
    const label = key.replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/[_-]+/g, ' ');
    return label[0].toUpperCase() + label.slice(1) + colon + value;
  }).join(' · ');
}

const tableCell = value => value.replaceAll('\\', '\\\\').replaceAll('|', '\\|').replace(/\r\n|\r|\n/g, '\\n');
export const tableRow = cells => '| ' + cells.map(tableCell).join(' | ') + ' |';
export const sourceLink = ({ title, url }) => `[${title.replace(/[\\[\]]/g, '\\$&')}](${new URL(url).href.replace(/[()]/g, '\\$&')})`;
export const withUnit = (value, unit, zh) => `${value}${unit === '%' || zh ? '' : ' '}${unit}`;

// selected comes from the definition's selection(card), filtered by input.selected upstream.
export function createSubmissionContext(card, input, { requestId, progress = [], selected = [] } = {}) {
  const zh = hasChineseText(card, input);
  const quoted = text => zh ? `「${text}」` : `"${text}"`;
  const title = quoted(card.title);
  const about = zh ? `关于${title}，` : `For ${title}, `;
  const colon = zh ? '：' : ': ';
  const sentenceEnd = zh ? '。' : '.';
  const aside = text => zh ? `（${text}）` : ` (${text})`;
  const label = card.submitLabel?.trim();
  const action = label && !genericSubmitLabels.has(label.toLowerCase()) ? label : '';
  const withAction = text => {
    if (!action) return text;
    const punctuation = /[.!?。！？]$/.test(action) ? '' : sentenceEnd;
    return text.replace(/[。.]$/, '') + colon + action + punctuation;
  };
  const [item] = selected;
  const fields = formatFilledFields(card, input, zh);
  const body = (opening, lines) => [about + opening, ...lines, ...fields].join('\n');
  const message = (opening, lines = [], closing) => closing
    ? body(opening, lines) + '\n\n' + withAction(closing)
    : body(withAction(opening), lines);
  const itemDetails = item => [item.description, attributeSummary(item.attributes, card.columns, zh)]
    .filter(text => text?.trim()).map(bullet);
  return { zh, quoted, title, about, colon, sentenceEnd, aside, action, withAction, selected, item, fields, body, message, itemDetails, requestId, progress };
}

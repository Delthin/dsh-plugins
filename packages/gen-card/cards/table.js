import { z } from 'zod';
import { baseCard, column, row, unique } from './shared.js';
import { scalarText, tableRow } from './submission-common.js';

export function csvText(columns, rows) {
  const cell = value => { const raw = String(value ?? ''); return '"' + (typeof value === 'string' && /^[\s]*[=+@-]/.test(raw) ? "'" + raw : raw).replaceAll('"', '""') + '"'; };
  return '\uFEFF' + [columns.map(column => cell(column.label)).join(','), ...rows.map(row => columns.map(column => cell(row.cells?.[column.id])).join(','))].join('\r\n');
}

export const definition = {
  schema: z.strictObject({
    ...baseCard, kind: z.literal('Table'),
    columns: z.array(column).min(1).max(20).refine(unique, 'Duplicate column ID'),
    rows: z.array(row).max(200).refine(unique, 'Duplicate ID'),
  }).superRefine((card, ctx) => {
    const columns = new Set(card.columns.map(column => column.id));
    card.rows.forEach((row, rowIndex) => {
      if (!row.cells) { ctx.addIssue({ code: 'custom', message: `Row ${row.id} is missing cells`, path: ['rows', rowIndex, 'cells'] }); return; }
      for (const key of Object.keys(row.cells)) if (!columns.has(key)) ctx.addIssue({ code: 'custom', message: `Row ${row.id} uses unknown table column ${key}`, path: ['rows', rowIndex, 'cells', key] });
      for (const column of card.columns) if (column.type === 'number' && row.cells[column.id] != null && typeof row.cells[column.id] !== 'number') ctx.addIssue({ code: 'custom', message: `Numeric column ${column.id} requires numbers`, path: ['rows', rowIndex, 'cells', column.id] });
    });
  }),
  purpose: '表格筛选、排序、多选及导出',
  example: {
    title: '预算明细（示例）',
    columns: [{ id: 'name', label: '项目', type: 'text' }, { id: 'cost', label: '预算（元）', type: 'number' }],
    rows: [
      { id: 'transport', cells: { name: '交通', cost: 120 } },
      { id: 'meal', cells: { name: '餐饮', cost: 80 } },
    ],
    submitLabel: '分析选中项',
  },
  rules: [
    'columns 至少 1 项且 ID 唯一；rows ID 唯一，可为空数组。',
    'cells 的键必须是已定义的 column；number 列的值必须为数字或 null。',
    '可多选行；导出 CSV 时对公式注入字符做转义。',
  ],
  selection: card => card.rows ?? [],
  describe(card, input, ctx) {
    const { zh, selected, item, message, fields } = ctx;
    if (!item) return message(zh ? '这次没勾选表格行，请继续。' : 'I didn’t select any rows this time. Please go ahead.');
    const table = [
      tableRow(card.columns.map(column => column.label)),
      tableRow(card.columns.map(() => '---')),
      ...selected.map(row => tableRow(card.columns.map(column => {
        const value = row.cells[column.id];
        return value == null ? '—' : scalarText(value, zh);
      }))),
    ];
    return message(zh ? '我选了这些数据：' : 'I selected these rows:', ['', ...table, ...(fields.length ? [''] : [])],
      zh ? '请基于这些数据继续。' : 'Please continue with these rows.');
  },
};

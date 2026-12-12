import { z } from 'zod';
import { displayBase, id, label, text, unique } from './shared.js';

const base = { ...displayBase, mode: z.literal('display').optional() };
const entries = (shape, max) => z.array(z.strictObject({ id, ...shape })).min(1).max(max).refine(unique, 'Duplicate ID');
const content = text.regex(/\S/);
const value = z.union([z.number(), label]);

export const Summary = {
  schema: z.strictObject({
    ...base, kind: z.literal('Summary'), lead: content,
    points: entries({ title: label, detail: content }, 12),
  }),
  purpose: '用一句结论和分项说明概括文章、会议或研究发现',
  example: {
    title: '候诊时间研究', lead: '早高峰加开一个分诊窗口后，患者的中位等候时间缩短了 9 分钟。',
    points: [
      { id: 'peak', title: '排队集中在上午', detail: '工作日 8:00 至 10:00 到院的人数占全天的 46%。' },
      { id: 'trial', title: '加开窗口后', detail: '试点期间，早高峰的中位等候时间从 24 分钟降至 15 分钟。' },
    ],
  },
};

export const Facts = {
  schema: z.strictObject({ ...base, kind: z.literal('Facts'), facts: entries({ label, value }, 30) }),
  purpose: '按名称和值列出单个对象的档案、参数或活动信息',
  example: {
    title: '城市声音档案展',
    facts: [
      { id: 'venue', label: '展厅', value: '市民文化中心 · 二层东厅' },
      { id: 'dates', label: '展期', value: '6 月 1 日至 8 月 31 日' },
      { id: 'hours', label: '开放时间', value: '周二至周日 10:00–18:00，17:30 停止入场' },
      { id: 'entry', label: '入场方式', value: '免费，凭当日预约码入场' },
    ],
  },
};

export const Metrics = {
  schema: z.strictObject({
    ...base, kind: z.literal('Metrics'),
    metrics: entries({ label, value, unit: label.optional(), note: label.optional() }, 12),
  }),
  purpose: '并列展示核心指标、单位与各自的比较基准',
  example: {
    title: '预约系统本周表现', description: '6 月 8 日至 14 日，与前一周相比',
    metrics: [
      { id: 'booked', label: '预约成功', value: '12,846', unit: '人次', note: '增加 1,206 人次' },
      { id: 'rate', label: '到场率', value: 91.2, unit: '%', note: '提高 3.4 个百分点' },
      { id: 'wait', label: '中位等候时间', value: 15, unit: '分钟', note: '缩短 9 分钟' },
    ],
  },
};

export const Breakdown = {
  schema: z.strictObject({
    ...base, kind: z.literal('Breakdown'), unit: label,
    parts: entries({ label, value: z.number().nonnegative() }, 8),
  }).refine(card => {
    const total = card.parts.reduce((sum, part) => sum + part.value, 0);
    return total > 0 && Number.isFinite(total);
  }, { path: ['parts'], message: 'Parts must have a positive, finite total' }),
  purpose: '用环图和明细展示同一总量的各部分占比',
  rules: ['parts 使用相同单位且互不重叠，合计须为有限正数。按原始值计算比例，不另传百分比或合计行。'],
  example: {
    title: '周末两日行程预算', unit: '元',
    parts: [
      { id: 'stay', label: '住宿', value: 480 }, { id: 'rail', label: '往返车票', value: 360 },
      { id: 'meals', label: '餐饮', value: 240 }, { id: 'local', label: '市内交通', value: 120 },
    ],
  },
};

export const Timeline = {
  schema: z.strictObject({
    ...base, kind: z.literal('Timeline'), events: entries({ time: label, title: label, detail: content.optional() }, 40),
  }),
  purpose: '按时间顺序讲述事件经过、版本演进或跨日里程碑',
  rules: ['按实际发生顺序提供 events。time 保留原始日期或时期，按输入顺序展示。'],
  example: {
    title: '一座旧车站变成图书馆',
    events: [
      { id: 'close', time: '2018 年', title: '末班列车驶离', detail: '客运迁入新站，原候车厅保留了木屋架和站钟。' },
      { id: 'build', time: '2021 年', title: '候车厅改造成阅览室', detail: '设计团队沿着原站台增设了采光窗和长桌。' },
      { id: 'open', time: '2023 年', title: '图书馆对外开放', detail: '旧售票窗口成为借还书处。' },
    ],
  },
};

export const Heatmap = {
  schema: z.strictObject({
    ...base, kind: z.literal('Heatmap'), unit: label, columns: entries({ label }, 20),
    rows: entries({ label, cells: z.record(id, z.number().nullable()) }, 40),
  }).superRefine((card, ctx) => {
    const keys = new Set(card.columns.map(column => column.id));
    card.rows.forEach((row, index) => {
      const ids = Object.keys(row.cells);
      if (ids.length !== keys.size || ids.some(key => !keys.has(key))) {
        ctx.addIssue({ code: 'custom', path: ['rows', index, 'cells'], message: 'Provide exactly one value per column; use null for missing data' });
      }
    });
  }),
  purpose: '用带数值的热力矩阵比较两个维度下的同一指标',
  rules: ['每行 cells 必须逐一对应 columns 的 ID；缺测填 null，零值填 0。全表使用同一单位与色阶。'],
  example: {
    title: '阅览室各时段上座率', unit: '%',
    columns: [{ id: 'mon', label: '周一' }, { id: 'tue', label: '周二' }, { id: 'wed', label: '周三' }, { id: 'thu', label: '周四' }, { id: 'fri', label: '周五' }],
    rows: [
      { id: 'am', label: '上午', cells: { mon: 42, tue: 38, wed: 46, thu: 51, fri: 32 } },
      { id: 'pm', label: '下午', cells: { mon: 75, tue: 82, wed: 91, thu: 87, fri: 65 } },
      { id: 'night', label: '晚间', cells: { mon: 68, tue: 76, wed: 72, thu: 69, fri: null } },
    ],
  },
};

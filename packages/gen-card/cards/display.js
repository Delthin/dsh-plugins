import { z } from 'zod';
import { displayBase, httpsUrl, id, image, label, text, unique } from './shared.js';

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

const figure = image.extend({
  alt: label.regex(/\S/), label: label.optional(), sourceUrl: httpsUrl.optional(),
});
const figureRule = 'url 填当前会话的完整 attachmentId 或核实过的 HTTPS 图片地址。alt 描述图片内容，label 可写图注或署名，sourceUrl 指向原文。';

export const Gallery = {
  schema: z.strictObject({
    ...base, kind: z.literal('Gallery'),
    images: z.array(figure.extend({ id })).min(2).max(30).refine(unique, 'Duplicate image ID'),
    credit: label.optional(), creditUrl: httpsUrl.optional(),
  }),
  purpose: '用主图和缩略图展示同一产品的多个角度，或把会话中的上传图片、生成图整理成画册',
  rules: [figureRule, '按浏览顺序提供 2–30 张图，首张为封面。每张图有独立的 id 和 alt，label 可写视角或图注。credit 可统一署名。'],
  example: {
    title: '富士 X100V',
    images: [
      { id: 'front', label: '正面 · 23 mm 定焦镜头', alt: '银色机身和黑色握柄之间，镜头外圈标着 23 mm。',
        url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/d/d5/Fujifilm_X100V_9_feb_2020a.jpg/1280px-Fujifilm_X100V_9_feb_2020a.jpg',
        sourceUrl: 'https://commons.wikimedia.org/wiki/File:Fujifilm_X100V_9_feb_2020a.jpg' },
      { id: 'grip', label: '侧前方 · 握柄弧度', alt: '斜看机身，可以看到握柄的弧度和镜头伸出的长度。',
        url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/2/21/Fujifilm_X100V_9_feb_2020c.jpg/1280px-Fujifilm_X100V_9_feb_2020c.jpg',
        sourceUrl: 'https://commons.wikimedia.org/wiki/File:Fujifilm_X100V_9_feb_2020c.jpg' },
      { id: 'top', label: '机顶 · 快门与曝光补偿拨盘', alt: '从上方看，快门按钮位于两个带刻度的拨盘之间。',
        url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/d/db/Fujifilm_X100V_9_feb_2020d.jpg/1280px-Fujifilm_X100V_9_feb_2020d.jpg',
        sourceUrl: 'https://commons.wikimedia.org/wiki/File:Fujifilm_X100V_9_feb_2020d.jpg' },
      { id: 'back', label: '机背 · 取景器与操控区', alt: '取景器在左上角，菜单和回放键沿屏幕右边排列。',
        url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/0/02/Fujifilm_X100V_9_feb_2020e.jpg/1280px-Fujifilm_X100V_9_feb_2020e.jpg',
        sourceUrl: 'https://commons.wikimedia.org/wiki/File:Fujifilm_X100V_9_feb_2020e.jpg' },
      { id: 'tilt', label: '翻折屏 · 低角度取景', alt: '屏幕从机背拉开，右侧的实体按键仍然露在外面。',
        url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a7/Fujifilm_X100V_9_feb_2020f.jpg/1280px-Fujifilm_X100V_9_feb_2020f.jpg',
        sourceUrl: 'https://commons.wikimedia.org/wiki/File:Fujifilm_X100V_9_feb_2020f.jpg' },
    ],
    credit: '摄影：昼落ち · CC BY-SA 4.0', creditUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
  },
};

export const Article = {
  schema: z.strictObject({
    ...base, kind: z.literal('Article'), cover: figure, lead: content,
    sections: entries({ title: label.optional(), text: content, image: figure.optional() }, 8),
  }),
  purpose: '围绕一个主题写图文特写，封面配导语，正文按段落穿插相关图片和出处',
  rules: [figureRule, '封面用于介绍主题；正文图片放进解释它的段落。按阅读顺序提供 sections。'],
  example: {
    title: '地球从月平线上升起',
    cover: {
      url: 'https://www.nasa.gov/wp-content/uploads/2023/03/apollo08_earthrise.jpg',
      alt: '灰色月面上方，蓝白相间的地球悬在黑色天空中',
      label: '《地出》摄影：比尔·安德斯 / NASA',
      sourceUrl: 'https://www.nasa.gov/image-article/apollo-8-earthrise/',
    },
    lead: '1968 年 12 月 24 日，阿波罗 8 号的宇航员看见一颗蓝白相间的地球，从灰色的月平线后缓缓升起。',
    sections: [
      { id: 'roll', title: '飞船转动，地球进入视野',
        text: '当时飞船正绕自身的轴线转动，舷窗也随之转向地球。安德斯抓住这个机会，拍下了月面上方的地球。',
        image: { url: 'https://svs.gsfc.nasa.gov/vis/a000000/a004100/a004129/csm_comp.0001.jpg', alt: '阿波罗 8 号飞船掠过月面的模拟画面',
          label: 'NASA 飞船姿态复原图', sourceUrl: 'https://svs.gsfc.nasa.gov/4129/' } },
      { id: 'camera', title: '另一台相机留下了线索',
        text: '另一台相机每 20 秒自动拍一次月面。研究人员把照片里的环形山与月球地形模型逐一对齐，从而还原了拍摄《地出》时飞船的朝向。' },
    ],
  },
};

const stepPhotos = 'https://raw.githubusercontent.com/Delthin/dsh-plugins/main/packages/gen-card/design/photos/';
export const IllustratedSteps = {
  schema: z.strictObject({
    ...base, kind: z.literal('IllustratedSteps'),
    steps: entries({ title: label, detail: content, image: figure }, 12),
  }),
  purpose: '每一步配一张实图，按操作顺序讲解教程、实验或装配过程',
  rules: [figureRule, '每步写明具体动作和能观察到的结果。需要勾选或跟踪完成进度时改用 Checklist。'],
  example: {
    title: '多逛 15 分钟，午饭仍在 11:15',
    steps: [
      { id: 'lock', title: '先固定午饭时间', detail: '在试用场打开「行程计划」，勾选午饭这一行的「确认」。11:15 变灰，表示时间已固定。',
        image: { url: stepPhotos + 'lock-lunch.png', alt: '11:15 的午饭已勾选确认，开始时间变灰' } },
      { id: 'extend', title: '把登塔时长改成 75 分钟', detail: '在「登塔俯瞰苏堤」一行，把 60 改为 75。开始时间仍然是 09:20。',
        image: { url: stepPhotos + 'extend-visit.png', alt: '登塔时长输入框内显示 75 分钟' } },
      { id: 'review', title: '核对两站之间的空档', detail: '点「就按这样」查看预览。登塔在 10:35 结束，离午饭还有 40 分钟。',
        image: { url: stepPhotos + 'review-trip.png', alt: '消息预览显示登塔于 10:35 结束，午饭仍在 11:15 开始' } },
    ],
  },
};

const percent = z.number().min(0).max(100);
export const AnnotatedImage = {
  schema: z.strictObject({
    ...base, kind: z.literal('AnnotatedImage'), image: figure,
    markers: entries({ xPct: percent, yPct: percent, title: label, detail: content }, 8)
      .refine(points => new Set(points.map(p => `${p.xPct},${p.yPct}`)).size === points.length, 'Markers must have distinct positions'),
  }),
  purpose: '在完整原图上标出位置，逐项解释照片、截图或示意图的细节',
  rules: [figureRule, '只标注实际看过的图。坐标以原图左上角为原点，xPct 向右、yPct 向下，范围均为 0–100。标注位置不得重叠；无法定位时改用 Article。'],
  example: {
    title: '长桥公园望向雷峰塔',
    image: { url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/6/63/Leifeng_Pagoda_and_West_Lake%2C_Hangzhou_120529_2.jpg/960px-Leifeng_Pagoda_and_West_Lake%2C_Hangzhou_120529_2.jpg', alt: '杭州西湖的石桥、对岸林带与远处的雷峰塔',
      label: '摄影：Daniel Vorndran / DXR · CC BY-SA 3.0',
      sourceUrl: 'https://commons.wikimedia.org/wiki/File:Leifeng_Pagoda_and_West_Lake,_Hangzhou_120529_2.jpg' },
    markers: [
      { id: 'bridge', xPct: 68, yPct: 81, title: '近处的拱桥', detail: '桥栏从左向右逐渐抬高，在画面右侧形成一道弧线。' },
      { id: 'shore', xPct: 21, yPct: 64, title: '湖对岸的树带', detail: '树下的水线横贯画面，把近处的石桥和远处的山坡分开。' },
      { id: 'pagoda', xPct: 48.3, yPct: 37, title: '远处的雷峰塔', detail: '塔身下半部被树冠遮住，层层挑起的塔檐露在山脊上方。' },
    ],
  },
};

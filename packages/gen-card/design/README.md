# GenCard 组件原型

将回答中的推荐、计划、证据和比较，呈现为可选择、可查看、可继续讨论的会话卡片。

当前为设计原型库：八类组件，每类两个高频原型，共16张独立概念图。图中数据用于演示界面，交互由设计说明定义。

直接打开 [原型画廊](./index.html) 浏览图片，点击图片查看原尺寸；每项的「设计与复用」说明用途、交互、组件网站参考和预计代码基础。统一视觉要求见 [设计规范](./DESIGN.md)。

## 组件目录

| 分类 | 组件 | 主要用途 |
| --- | --- | --- |
| 对象推荐 | [图文候选推荐](./prototypes/media-recommendation/README.md) | 地点、商品、课程 |
| 对象推荐 | [紧凑候选选择](./prototypes/selection-list/README.md) | 资料、资源、岗位 |
| 方案比较 | [属性比较](./prototypes/attribute-comparison/README.md) | 产品、套餐、技术方案 |
| 方案比较 | [指标权衡](./prototypes/tradeoff-comparison/README.md) | 模型、方法、服务 |
| 时间安排 | [可编辑时间计划](./prototypes/time-plan/README.md) | 日程、行程、学习安排 |
| 时间安排 | [执行清单](./prototypes/checklist/README.md) | 工作步骤、准备清单 |
| 证据阅读 | [结论与依据](./prototypes/claim-evidence/README.md) | 论文、检索、条款核查 |
| 证据阅读 | [来源筛选](./prototypes/source-list/README.md) | 资料检索、研究阅读 |
| 状态与流程 | [阶段进度](./prototypes/stage-progress/README.md) | 检查、转换、长任务 |
| 状态与流程 | [批量结果](./prototypes/batch-results/README.md) | 批量转换、导入、校验 |
| 指标与图表 | [趋势图](./prototypes/trend-chart/README.md) | 实验、费用、性能趋势 |
| 指标与图表 | [分类指标比较](./prototypes/bar-comparison/README.md) | 方法、模型、费用对比 |
| 差异检查 | [文本与代码差异](./prototypes/text-diff/README.md) | 代码、配置、文案 |
| 差异检查 | [图片前后对照](./prototypes/image-comparison/README.md) | 图片编辑、界面回归 |
| 结构探索 | [关系图与详情](./prototypes/relation-graph/README.md) | 调用、依赖、流程 |
| 结构探索 | [层级树与详情](./prototypes/tree-inspector/README.md) | 项目、文档、知识目录 |

## 复用方向

- DSH 原生消息插槽承载界面，会话服务接收显式提交的动作。
- Ant Design X Card 作为结构化渲染候选；`commands` 输入界面与数据更新，`onAction` 输出用户动作。当前核查版本2.10.0的类型覆盖A2UI0.8/0.9。
- Ant Design提供基础控件；图表评估ECharts，代码差异与文件打开优先复用DSH公开能力。
- 参考组件网站的布局和状态，统一映射到DSH主题；每项设计说明列出具体复用部分。

## 文件组织

每个组件目录包含 [原型目录](./prototypes/)中的图片、设计说明和生成记录。[组件清单](./catalog.json)提供相对路径，便于后续组件目录与文档使用。生成记录保存提示词与实际模型，图片保持原始清晰度。

## 许可与参考素材

当前仓库用于本地设计评审。引用网站及第三方代码按各自许可采用，付费组件按条目授权。原型中的照片和图形来自imagegen，未从参考站复制素材。后续发布前单独确认设计资产与第三方代码的分发范围。

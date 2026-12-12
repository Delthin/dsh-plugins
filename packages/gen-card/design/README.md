# GenCard 使用示例

用浏览器打开[试用场](./index.html)，就能直接操作示例卡片。拿到单文件版时，打开 `GenCard.html` 即可；从仓库下载时，请先解压并保留本目录的内容。两种方式都能离线使用。

**先把自己的图片排成[画册](./index.html#Gallery/display)。** 点「选择本机图片」，一次选 2–30 张。点击主图查看原图，点「重置」恢复相机示例。

**想看图文排版，先读[《地出》特写](./index.html#Article/display)。** 再打开[西湖照片](./index.html#AnnotatedImage/display)，点「远处的雷峰塔」找到画面里的位置。

**想亲手操作，从[分步图解](./index.html#IllustratedSteps/display)打开[行程计划](./index.html#Plan/interactive)。** 勾选 11:15 的午饭，把登塔时长改为 75 分钟，点击「就按这样」。下方会显示原本要发给助手的消息，登塔结束时间是 10:35，午饭仍在 11:15。

- 试用场只在当前页面预览，提交不会联系助手。切换示例时会保留输入；「重置」只还原当前示例。刷新或关闭页面会清空全部试用记录。
- 在电脑左栏搜索示例，或用手机顶部的「选择示例」切换。想在真实对话中使用时，点击「复制提问」，粘贴到已启用 GenCard 的 DSH 会话。
- [原型画廊](./index.html#gallery)保留 44 张界面图。点击图片放大，或点「试用此例」打开对应卡片。

29 种组件中，15 种可以切换展示与交互，10 种只供阅读，4 种专门接收输入。下表列出每种组件的操作说明与截图。

## 图文与摘要

| 使用示例 | 展示图 | 交互图 |
| --- | --- | --- |
| [多图画册](./prototypes/gallery/README.md) | [查看实图](./prototypes/gallery/display.png) · [打开示例](./index.html#Gallery/display) | — |
| [图文特写](./prototypes/article/README.md) | [查看实图](./prototypes/article/display.png) · [打开示例](./index.html#Article/display) | — |
| [分步图解](./prototypes/illustrated-steps/README.md) | [查看实图](./prototypes/illustrated-steps/display.png) · [打开示例](./index.html#IllustratedSteps/display) | — |
| [看图标注](./prototypes/annotated-image/README.md) | [查看实图](./prototypes/annotated-image/display.png) · [打开示例](./index.html#AnnotatedImage/display) | — |
| [图文候选推荐](./prototypes/media-recommendation/README.md) | [地点与图文介绍](./prototypes/media-recommendation/display.png) | [保留图文候选](./prototypes/media-recommendation/interactive.png) |
| [资料速览](./prototypes/facts/README.md) | [资料速览](./prototypes/facts/prototype.png) | — |
| [内容摘要](./prototypes/summary/README.md) | [内容摘要](./prototypes/summary/prototype.png) | — |

## 数据与图表

| 使用示例 | 展示图 | 交互图 |
| --- | --- | --- |
| [指标概览](./prototypes/metrics/README.md) | [指标概览](./prototypes/metrics/prototype.png) | — |
| [构成占比](./prototypes/breakdown/README.md) | [构成占比](./prototypes/breakdown/prototype.png) | — |
| [热力矩阵](./prototypes/heatmap/README.md) | [热力矩阵](./prototypes/heatmap/prototype.png) | — |
| [趋势图](./prototypes/trend-chart/README.md) | [趋势读数](./prototypes/trend-chart/display.png) | [选择分析区间](./prototypes/trend-chart/interactive.png) |
| [分类指标比较](./prototypes/bar-comparison/README.md) | [分类比较](./prototypes/bar-comparison/display.png) | [选择比较对象](./prototypes/bar-comparison/interactive.png) |
| [数据明细](./prototypes/data-table/README.md) | [数据明细](./prototypes/data-table/prototype.png) | [筛选与导出](./prototypes/data-table/interactive.png) |

## 时间与任务

| 使用示例 | 展示图 | 交互图 |
| --- | --- | --- |
| [事件时间线](./prototypes/timeline/README.md) | [事件时间线](./prototypes/timeline/prototype.png) | — |
| [可编辑时间计划](./prototypes/time-plan/README.md) | [行程一览](./prototypes/time-plan/display.png) | [调整行程](./prototypes/time-plan/interactive.png) |
| [阶段进度](./prototypes/stage-progress/README.md) | [执行进度](./prototypes/stage-progress/display.png) | [按进度继续处理](./prototypes/stage-progress/interactive.png) |
| [批量结果](./prototypes/batch-results/README.md) | [批量结果](./prototypes/batch-results/display.png) | [选取处理项](./prototypes/batch-results/interactive.png) |
| [执行清单](./prototypes/checklist/README.md) | — | [执行清单](./prototypes/checklist/interactive.png) |

## 比较与决策

| 使用示例 | 展示图 | 交互图 |
| --- | --- | --- |
| [属性比较](./prototypes/attribute-comparison/README.md) | [属性对照](./prototypes/attribute-comparison/display.png) | [比较并选择](./prototypes/attribute-comparison/interactive.png) |
| [指标权衡](./prototypes/tradeoff-comparison/README.md) | [加权得分](./prototypes/tradeoff-comparison/display.png) | [调整指标权重](./prototypes/tradeoff-comparison/interactive.png) |
| [紧凑候选选择](./prototypes/selection-list/README.md) | — | [单项选择](./prototypes/selection-list/interactive.png) |
| [结构化表单](./prototypes/form/README.md) | — | [结构化表单](./prototypes/form/prototype.png) |
| [操作确认](./prototypes/confirmation/README.md) | — | [操作确认](./prototypes/confirmation/prototype.png) |

## 证据与差异

| 使用示例 | 展示图 | 交互图 |
| --- | --- | --- |
| [来源筛选](./prototypes/source-list/README.md) | [原文摘录](./prototypes/source-list/display.png) | [选择引用来源](./prototypes/source-list/interactive.png) |
| [结论与依据](./prototypes/claim-evidence/README.md) | [结论与依据](./prototypes/claim-evidence/display.png) | [选取结论](./prototypes/claim-evidence/interactive.png) |
| [文本与代码差异](./prototypes/text-diff/README.md) | [文本变化](./prototypes/text-diff/display.png) | [逐行批注](./prototypes/text-diff/interactive.png) |
| [图片前后对照](./prototypes/image-comparison/README.md) | [图片对照](./prototypes/image-comparison/display.png) | [选择图片版本](./prototypes/image-comparison/interactive.png) |

## 关系与层级

| 使用示例 | 展示图 | 交互图 |
| --- | --- | --- |
| [关系图与详情](./prototypes/relation-graph/README.md) | [关系图](./prototypes/relation-graph/display.png) | [选取关联节点](./prototypes/relation-graph/interactive.png) |
| [层级树与详情](./prototypes/tree-inspector/README.md) | [层级目录](./prototypes/tree-inspector/display.png) | [定位目录项](./prototypes/tree-inspector/interactive.png) |

## 图片来源

- [富士 X100V 的五张照片](./prototypes/gallery/README.md)由昼落ち拍摄，按 [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) 授权。画册保留原图比例，缩略图按框裁切。

- [《地出》](https://www.nasa.gov/image-article/apollo-8-earthrise/)由阿波罗 8 号宇航员比尔·安德斯拍摄。飞船姿态复原图和拍摄角度的分析来自 [NASA Scientific Visualization Studio](https://svs.gsfc.nasa.gov/4129/)。

- [西湖照片](<https://commons.wikimedia.org/wiki/File:Leifeng_Pagoda_and_West_Lake,_Hangzhou_120529_2.jpg>)由 Daniel Vorndran / DXR 拍摄，按 [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) 授权；图文卡按画面比例裁切照片，照片及裁切版本沿用该许可。
- [米德湖卫星影像与摘录](<https://science.nasa.gov/earth/earth-observatory/lake-mead-keeps-dropping-150111/>)来自 NASA Earth Observatory，制图为 Lauren Dauphin，数据来自 USGS Landsat。
- 原始概念图的生成信息保留在各组件目录。当前原型的[渲染记录](./capture.json)、[图片索引](./catalog.json)和[设计规范](./DESIGN.md)供维护时查阅。

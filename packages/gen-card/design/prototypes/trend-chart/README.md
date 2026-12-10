# 趋势图与区间查看

![趋势图原型](./prototype.png)

用于观察随时间或轮次变化的指标，适合实验、费用、性能和业务趋势。默认展示少量系列、单位、时间范围与当前选中点，原始数值与图形共享数据源。

## 展示与交互

原型在第3轮显示交叉线与两系列读数。支持切换区间、隐藏系列、键盘移动选中点及导出数据；原型示例 A 为60、70、78，B为65、80、86，改善幅度分别为18与21个百分点。折线和坐标轴保持直线，表格行不使用胶囊背景。

## 设计参考

- [Tremor 图表组件](https://tremor.so/blocks)：学习图表、图例与数据摘要的组织。
- [Ant Design Segmented](https://ant.design/components/segmented/)：参考区间切换与选中反馈。

## 预计代码复用

优先使用 ECharts 按需引入 line、grid、tooltip、legend；复用 Ant Design Segmented 与 Checkbox。需要实现统一图表主题、图表与数据行的选择同步，以及导出字段映射。ECharts 为 Apache-2.0，Ant Design 为 MIT；不需要安装完整可视化平台。

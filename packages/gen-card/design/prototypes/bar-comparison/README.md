# 分类指标比较

![分类指标比较原型](./prototype.png)

用于比较少量候选的同一指标，适合实验方法、模型、服务和费用方案。默认展示名称、指标值、单位及原始数据行；选择不同指标时同时更新坐标轴与单位。

## 展示与交互

原型选中方法B，准确率为86%，方法A为78%；耗时分别为2.6秒和1.2秒。柱形从零基线开始，顶部和底部保持直角，不用圆柱、胶囊、渐变面积或截断坐标夸大差距。悬停或键盘选择显示同一份读数，数据行同步高亮。

## 设计参考

- [Tremor Blocks](https://tremor.so/blocks)：参考紧凑指标比较与数据表联动。
- [Ant Design Table](https://ant.design/components/table/)：参考列对齐、数值格式和选中行。

## 预计代码复用

使用 ECharts bar，明确设置 barBorderRadius/对应版本的 borderRadius 为0；控件复用 Ant Design Segmented，明细以原生表格或 Ant Table呈现。需要实现单位格式、指标切换、选择状态及无障碍数据替代。图表数据和标签由同一模型提供。

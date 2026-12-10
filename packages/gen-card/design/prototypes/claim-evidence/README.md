# 结论与依据

![结论与依据原型](prototype.png)

这个组件把回答里的一句结论和支撑它的原始证据放在同一张卡片里，解决「结论从哪来」的信任问题。默认内容分三层：顶部是加粗结论句；中间是两列对比数据（示例中方法 B 准确率 86%、方法 A 78%，相同评测预算、各 500 条样本），让读者先看到量化差距；底部是原文引用区，关键句带浅蓝高亮。图中全部为虚构示例数据，不代表真实评测结果。

交互状态上，原型展示的是来源浮层已打开的时刻：点击或悬停高亮句，右侧浮出 popover，显示来源标题、作者、年份和摘录，并提供「查看原文」跳转；浮层锚定在高亮句旁，不遮挡正文。「展开完整依据」按钮用于从摘要切换到全文。实现时浮层出入场用短促的 opacity/scale 过渡并锚定触发元素，遵循 prefers-reduced-motion 降级为淡入。

设计参考：[UntitledUI 组件库](https://www.untitledui.com/react/components)的 tooltip/popover 比例与阴影，[Radix Themes Playground](https://www.radix-ui.com/themes/playground)的 Callout 与 Quote 排版。预计复用：已核实接口的候选依赖 Ant Design X Card 2.10.0 作为卡片外壳（自定义 React 组件渲染进消息流），Ant Design 的 Popover、Typography 与 Button 直接承担浮层和按钮；高亮句与来源的锚定映射、结论-数据-引文三段数据结构需要自己实现。以上均为预估复用，尚未安装；引用社区条目时按条目核对授权。
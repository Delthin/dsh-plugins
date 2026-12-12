Generate an SVG of a pelican riding a bicycle.

请将画作保存为 `/app/work/pelican.svg`。画面要让人一眼认出鹈鹕，尤其是长喙和喉囊；看得清它坐在车座上，双脚踩着脚踏。

**自动判分只检查 SVG 结构。** 人工对照时看鹈鹕的特征、骑姿、前后遮挡和脚踏接触。

- 文件使用 UTF-8，最大 256 KiB，根元素声明 SVG 命名空间和有效的 `viewBox`。
- 仅使用 `svg title desc g path rect circle ellipse line polyline polygon` 元素。直接用属性指定颜色，不使用脚本、事件、样式表、style 属性、DTD 或资源引用。
- 至少有一条非空路径。两个车轮用 `circle` 绘制，圆心和半径用画布坐标中的纯数字表示，圆完整位于画布内，水平方向不重叠。

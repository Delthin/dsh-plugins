# 关系图与详情

![关系图与详情原型](prototype.png)

这个组件回答「系统里谁调用谁、出问题该看哪」：左侧一张极简调用关系图，右侧联动显示选中节点的工程详情。原型用三个节点表达一条典型链路——请求入口 → API 客户端 → 远程服务，节点间细箭头标注「调用」。图中结构与数值均为示例，不对应任何真实线上服务。

交互状态上，「API 客户端」处于选中态：蓝色细描边加极浅蓝底，右侧详情随之切换，显示超时设置 5000ms、重试次数 2 次、代码位置 src/client/api.ts:42（等宽字体浅灰底），底部提供「查看代码」和「复制路径」两个动作。实现时点击节点立即更新选中描边与详情面板，详情切换用轻微交叉淡入而非整块重排；节点保持直角或 4px 小圆角，避免图形胶囊化。

设计参考：[Radix Themes Playground](https://www.radix-ui.com/themes/playground)的面板分隔与键值行排版，[Shadcnblocks](https://www.shadcnblocks.com/)的 dashboard 双栏区块（社区条目，按条目授权）。预计复用：Ant Design X Card 2.10.0 作外壳，Ant Design 的 Descriptions/Button 承担详情区；三节点以内的简图直接用 SVG 手写即可，若后续扩展到复杂拓扑再评估 @xyflow/react（React Flow，MIT）这类专用图库。节点选中联动与代码位置跳转协议需要自己实现。以上为预估复用，尚未安装。
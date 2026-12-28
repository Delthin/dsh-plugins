---
"@delthin/dsh-agent-roles": patch
---

修复下拉框在透明界面主题下不可读的问题：原生 `<select>` 的弹出列表沿用元素背景色，主题令牌一旦被界面皮肤改成半透明就会透出背景，导致浅色文字落在浅色列表上。所有下拉框改用不透明的系统色 `Canvas`（随宿主设置的 `color-scheme` 自动深浅）。

Fix unreadable selects when a skin makes surface tokens translucent: the native `<select>` popup follows the element background, so use the opaque `Canvas` system color, which follows the host `color-scheme`.

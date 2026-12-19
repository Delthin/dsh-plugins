---
"@delthin/dsh-agent-roles": patch
---

修复深色模式下角色模型下拉列表白底白字、无法辨认的问题：模型选择控件改用不透明背景，不再依赖原生 select 的默认白色弹出背景。

Fix unreadable model dropdown in dark mode: the model picker now uses an opaque background instead of `transparent`.

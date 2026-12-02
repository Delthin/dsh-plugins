在 `/app/sqlite-revenue` 修复 `query.sql`，按现金实际发生月份计算净收入。

输入数据库为 `input/orders.sqlite`，原始记录也列在 `input/source.json` 中：
- `orders(id, paid_at, status, amount_cents)` 保存订单，`id` 是主键。
- `refunds(id, order_id, refunded_at, amount_cents)` 保存退款，同一订单可以发生多次退款。
- 日期均为有效的 `YYYY-MM-DD`，金额为非负整数分，所有退款的订单都存在。

只统计 `status = 'paid'` 的订单及这些订单的退款。订单收入计入 `paid_at` 所在月份；退款计入 `refunded_at` 所在月份，即使退款发生在其他月份。已取消订单的金额和退款均忽略。

查询必须是单条只读 SQL，列名与顺序固定为：
`month,paid_orders,gross_cents,refund_cents,net_cents`。

`month` 为 `YYYY-MM`；`paid_orders` 是当月支付订单数；`gross_cents` 是当月支付金额之和；`refund_cents` 是当月退款之和；`net_cents = gross_cents - refund_cents`。所有数值列均为整数，缺少一侧事件时填 0。仅返回有符合条件支付或退款事件的月份，按月份升序排列；只有退款的月份也必须保留，净收入可以为负数。无符合条件的事件时返回零行。

使用 `python3 report.py --database input/orders.sqlite --query query.sql --output out/monthly.csv` 查看结果。验证器会在多个独立数据库上执行你提交的 SQL，包括多次退款、跨年、只有退款的月份及无有效订单的情形。请修复查询，不要改写输入数据库或原始记录。

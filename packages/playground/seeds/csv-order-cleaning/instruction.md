在 `/app/csv-cleaning` 完成订单 CSV 清洗程序 `clean_orders.py`。

运行入口固定为 `python3 clean_orders.py --input input/orders.csv --output out`。输入为 UTF-8 CSV，表头依次是 `order_id,updated_at,customer,amount,status`，每行字段数量正确。程序还会使用其他输入文件和输出目录验证。

清洗规则：
- 每个字段先去除首尾空白。订单编号与客户名不能为空。
- 更新时间必须为有效 UTC 日期时间，严格采用 `YYYY-MM-DDTHH:MM:SSZ`。
- 金额必须为 1–9 位数字，可带一位或两位小数；不得有符号、指数或超过两位的小数。状态只允许 `paid` 或 `cancelled`。
- 不符合以上任一条件的行计为无效行，整行丢弃。先过滤无效行，再按订单编号去重：保留更新时间最新的有效行；时间相同时保留输入中最后出现的有效行。
- 清洗结果按订单编号的字符串升序排列，金额统一为两位小数。取消订单仍保留在结果中。

输出目录内写入两份文件，每次运行都替换旧结果：
- `cleaned.csv`：保留上述表头顺序，写入清洗后的行。
- `summary.json`：仅包含整数 `input_rows`（输入数据行数，不含表头）、`invalid_rows`、`duplicate_rows`（有效行数减去保留行数）、`output_rows`，以及字符串 `paid_total`（保留的 paid 订单金额之和，精确到两位小数）。

只有表头的输入应生成空表和零计数，`paid_total` 为 `"0.00"`。保留原始输入文件，不得改写输入来满足检查；使用 Python 标准库即可。

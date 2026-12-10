SELECT substr(paid_at, 1, 7) AS month, COUNT(*) AS paid_orders,
       SUM(amount_cents) AS gross_cents, 0 AS refund_cents,
       SUM(amount_cents) AS net_cents
FROM orders
WHERE status = 'paid'
GROUP BY month
ORDER BY month;

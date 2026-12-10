WITH movements AS (
    SELECT substr(paid_at, 1, 7) AS month, 1 AS paid_orders,
           amount_cents AS gross_cents, 0 AS refund_cents
    FROM orders WHERE status = 'paid'
    UNION ALL
    SELECT substr(r.refunded_at, 1, 7), 0, 0, r.amount_cents
    FROM refunds AS r JOIN orders AS o ON o.id = r.order_id
    WHERE o.status = 'paid' 
)
SELECT month, SUM(paid_orders) AS paid_orders,
       SUM(gross_cents) AS gross_cents, SUM(refund_cents) AS refund_cents,
       SUM(gross_cents) - SUM(refund_cents) AS net_cents
FROM movements
GROUP BY month
ORDER BY month;

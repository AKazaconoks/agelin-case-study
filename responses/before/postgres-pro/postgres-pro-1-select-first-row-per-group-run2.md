<!-- before / postgres-pro / postgres-pro-1-select-first-row-per-group / run 2 -->

**Duration**: 35.3s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the postgres-pro agent's full answer:

---

This is a classic **"greatest-n-per-group"** problem in SQL. PostgreSQL has no `FIRST()` aggregate, but offers several clean solutions.

---

## Approach 1: `DISTINCT ON` (PostgreSQL-specific, recommended)

```sql
SELECT DISTINCT ON (customer)
    id,
    customer,
    total
FROM purchases
ORDER BY customer, total DESC;
```

`DISTINCT ON (customer)` keeps exactly one row per unique `customer`. The `ORDER BY` controls *which* row is kept — here, the one with the highest `total`. The `customer` column must appear first in `ORDER BY`.

If you need the final result sorted by `total DESC`, wrap it:

```sql
SELECT *
FROM (
    SELECT DISTINCT ON (customer) id, customer, total
    FROM purchases
    ORDER BY customer, total DESC
) sub
ORDER BY total DESC;
```

---

## Approach 2: `ROW_NUMBER()` Window Function

```sql
SELECT id, customer, total
FROM (
    SELECT id, customer, total,
           ROW_NUMBER() OVER (PARTITION BY customer ORDER BY total DESC) AS rn
    FROM purchases
) ranked
WHERE rn = 1;
```

`ROW_NUMBER()` assigns a rank within each `customer` partition. The outer query filters to rank `1`. For ties where you want *all* matching rows, swap `ROW_NUMBER()` for `RANK()`.

---

## Approach 3: JOIN + Aggregation (most portable)

```sql
SELECT p.id, p.customer, p.total
FROM purchases p
JOIN (
    SELECT customer, MAX(total) AS max_total
    FROM purchases
    GROUP BY customer
) agg ON p.customer = agg.customer
      AND p.total = agg.max_total;
```

Standard SQL — works on any database. Note: returns **multiple rows per customer if there are ties**.

---

## Trade-off Summary

| Approach | Handles Ties | Performance | Portability |
|---|---|---|---|
| `DISTINCT ON` | One winner (by `ORDER BY`) | Excellent — single scan | PostgreSQL only |
| `ROW_NUMBER()` | One winner (`RANK()` for all tied) | Good — single scan + filter | Standard SQL |
| JOIN + `MAX()` | All tied rows returned | Two scans | Standard SQL (all DBs) |

---

## Recommendation

**Use `DISTINCT ON` for PostgreSQL.** It is the most idiomatic, concise, and performant option. Add a supporting index for production workloads to enable a single index scan:

```sql
CREATE INDEX idx_purchases_customer_total ON purchases (customer, total DESC);
```

Use `ROW_NUMBER()` when you need cross-database portability or more complex tie-breaking (e.g., `ORDER BY total DESC, id ASC`).
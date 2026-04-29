<!-- after / postgres-pro / postgres-pro-1-select-first-row-per-group / run 2 -->

**Duration**: 43.7s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
## Diagnosis

There is no `FIRST()` aggregate in standard SQL or PostgreSQL. The two idiomatic solutions are `DISTINCT ON` (PostgreSQL-specific) and `ROW_NUMBER()` (standard SQL). They are not interchangeable — each has different readability, optimizer behavior, and composability characteristics.

---

## 1. `DISTINCT ON` — Idiomatic PostgreSQL

```sql
SELECT DISTINCT ON (customer)
    id,
    customer,
    total
FROM purchases
ORDER BY customer, total DESC, id;  -- id breaks ties deterministically
```

**How it works:** `DISTINCT ON (customer)` keeps exactly one row per distinct value of `customer`. The `ORDER BY` clause controls *which* row is kept — the first row in the sort order for each group. The `DISTINCT ON` expressions must appear leftmost in `ORDER BY`.

**Notes:**
- `ORDER BY customer` is required — `DISTINCT ON` picks the *first* row after sorting; without it, the result is non-deterministic.
- The trailing `, id` is a tie-breaker: if two rows have the same `customer` and `total`, the lower `id` wins.
- To present the final result in a different order, wrap it in a subquery:

```sql
SELECT *
FROM (
    SELECT DISTINCT ON (customer)
        id, customer, total
    FROM purchases
    ORDER BY customer, total DESC, id
) sub
ORDER BY total DESC;
```

---

## 2. `ROW_NUMBER()` — Standard SQL Window Function

```sql
SELECT id, customer, total
FROM (
    SELECT
        id,
        customer,
        total,
        ROW_NUMBER() OVER (
            PARTITION BY customer
            ORDER BY total DESC, id
        ) AS rn
    FROM purchases
) ranked
WHERE rn = 1;
```

**Variant — use `RANK()` if you want all tied rows:**

```sql
SELECT id, customer, total
FROM (
    SELECT
        id, customer, total,
        RANK() OVER (PARTITION BY customer ORDER BY total DESC) AS rnk
    FROM purchases
) ranked
WHERE rnk = 1;
```

`RANK()` returns all rows that share the top value per customer. `ROW_NUMBER()` always returns exactly one.

---

## 3. Performance & Index Recommendations

**Which is faster?** For simple top-1-per-group queries, `DISTINCT ON` is typically faster — the planner can satisfy it with a single index scan (no subquery, no extra sort step). `ROW_NUMBER()` always materializes a subquery and adds a window function pass.

**The index that helps both:**

```sql
CREATE INDEX purchases_customer_total_idx
    ON purchases (customer, total DESC, id);
```

- `customer` matches the `DISTINCT ON` / `PARTITION BY` grouping key.
- `total DESC` matches the `ORDER BY` inside the window or `DISTINCT ON` sort, enabling an Index Scan instead of a Sort node.
- `id` as the trailing column satisfies the tie-breaker without a heap fetch.

With this index, `DISTINCT ON` can use an Index Scan that reads exactly one entry per distinct `customer` (PostgreSQL's skip-scan via `Unique` + `Index Scan` nodes). Confirm with `EXPLAIN (ANALYZE, BUFFERS)`.

---

## Summary

| Approach | Standard SQL | Returns tied rows | Composable | Index skip |
|---|---|---|---|---|
| `DISTINCT ON` | PostgreSQL only | No (first only) | Requires subquery for outer ORDER BY | Yes |
| `ROW_NUMBER()` | Yes (SQL:2003) | No (first only) | Yes, naturally | Less direct |
| `RANK()` | Yes | Yes (all tied) | Yes, naturally | Less direct |

**Recommendation:** Use `DISTINCT ON` for straightforward top-1-per-group in PostgreSQL — it's more concise and the planner handles it efficiently with the right index. Switch to `ROW_NUMBER()` when portability matters, when you need top-N (e.g., top 3 per customer), or when composing inside a larger CTE.
<!-- after / postgres-pro / postgres-pro-1-select-first-row-per-group / run 1 -->

**Duration**: 46.2s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
## Diagnosis

PostgreSQL has no `FIRST()` aggregate. The four canonical approaches — `DISTINCT ON`, `ROW_NUMBER()`, correlated subquery with `MAX`, and `LATERAL` join — all solve this, but differ in tie-breaking semantics, optimizer behaviour, and index friendliness.

---

## Suggested SQL — All Four Approaches

### 1. `DISTINCT ON` (idiomatic PostgreSQL, usually fastest)

```sql
SELECT DISTINCT ON (customer)
       id, customer, total
FROM   purchases
ORDER  BY customer, total DESC;
```

**How it works:** PostgreSQL sorts the full result set by `(customer, total DESC)`, then keeps only the first row per distinct value of `customer`. The `DISTINCT ON` expression must be the leading key(s) of `ORDER BY`.

**Tie-breaking:** when two rows share the same `customer` and `total`, the winner is arbitrary unless you add a third sort key (e.g. `ORDER BY customer, total DESC, id ASC` to take the lowest `id`).

---

### 2. `ROW_NUMBER()` window function (portable, explicit tie control)

```sql
SELECT id, customer, total
FROM (
    SELECT id, customer, total,
           ROW_NUMBER() OVER (
               PARTITION BY customer
               ORDER BY total DESC, id ASC   -- id ASC breaks ties deterministically
           ) AS rn
    FROM purchases
) ranked
WHERE rn = 1;
```

**How it works:** the window function assigns a rank within each `customer` partition. The outer `WHERE rn = 1` filters to the winner. `RANK()` would return multiple rows on a tie; `ROW_NUMBER()` always returns exactly one.

**Trade-offs:** one extra projection + filter step vs. `DISTINCT ON`. The planner must materialise the subquery before filtering, so it cannot push the `WHERE rn = 1` inside the window — slightly more work on large tables without a good index.

---

### 3. Correlated subquery / `MAX` (simple, limited to one column)

```sql
SELECT id, customer, total
FROM   purchases p
WHERE  total = (
    SELECT MAX(total)
    FROM   purchases p2
    WHERE  p2.customer = p.customer
);
```

**How it works:** for every row in the outer query, the subquery finds the maximum `total` for that customer. Only rows where `total` equals that max survive.

**Trade-offs:**
- Returns **all** tied rows (if two purchases share the max `total` for a customer, you get both).
- The correlated subquery executes once per outer row unless the planner converts it to a hash join (it usually does on Postgres 14+, but verify with `EXPLAIN`).
- Only recovers one aggregate column cleanly.

---

### 4. `LATERAL` join (most flexible for multi-row-per-group needs)

```sql
SELECT p.id, c.customer, p.total
FROM (
    SELECT DISTINCT customer FROM purchases
) c
CROSS JOIN LATERAL (
    SELECT id, total
    FROM   purchases
    WHERE  customer = c.customer
    ORDER  BY total DESC, id ASC
    LIMIT  1
) p;
```

**How it works:** the outer query enumerates distinct customers; the `LATERAL` subquery fires once per customer, fetching the top-1 row using `ORDER BY … LIMIT 1`. The planner can satisfy each lateral invocation with an index seek.

**Trade-offs:** shines when you need top-N (change `LIMIT 1` to `LIMIT 5`) or need to pull many columns without window-function overhead. Overkill for the simple top-1 case where `DISTINCT ON` is cleaner.

---

## Index Recommendations

All four approaches benefit from the same composite index:

```sql
-- Covers ORDER BY (customer, total DESC) used by DISTINCT ON and LATERAL
CREATE INDEX purchases_customer_total_idx
    ON purchases (customer, total DESC);

-- For index-only scans that also need id:
CREATE INDEX purchases_customer_total_id_idx
    ON purchases (customer, total DESC)
    INCLUDE (id);
```

Without this index, all four approaches fall back to a `Sort` + `Seq Scan`, which degrades linearly on large tables.

---

## Tie-breaking Summary

| Approach | Tie behaviour | How to make deterministic |
|---|---|---|
| `DISTINCT ON` | Arbitrary among ties | Add a third `ORDER BY` key (e.g. `id ASC`) |
| `ROW_NUMBER()` | Controlled by `ORDER BY` inside `OVER` | Add `id ASC` inside `OVER (… ORDER BY total DESC, id ASC)` |
| Correlated `MAX` | Returns **all** tied rows | Requires a second correlated subquery to collapse |
| `LATERAL` | Controlled by inner `ORDER BY` | Add `id ASC` to inner `ORDER BY` |

---

## Recommendation

- **Default choice:** `DISTINCT ON` — idiomatic, readable, and fast with the composite index.
- **When portability or explicit tie control matters:** `ROW_NUMBER()`.
- **When you need top-N (not just top-1) per group:** `LATERAL` with `LIMIT N`.
- **Avoid** the correlated `MAX` approach in production on large tables — tie semantics are surprising and the plan is harder to control.
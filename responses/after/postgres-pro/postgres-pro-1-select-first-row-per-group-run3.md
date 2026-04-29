<!-- after / postgres-pro / postgres-pro-1-select-first-row-per-group / run 3 -->

**Duration**: 48.9s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
## Diagnosis

There is no `FIRST()` aggregate in standard SQL or PostgreSQL. The core problem is selecting non-aggregated columns (`id`, `total`) that correspond to a specific row within each group — the row with the maximum `total` per `customer`. Three idiomatic PostgreSQL solutions exist, each with different planner behavior and tie-breaking semantics.

---

## Runnable Setup

```sql
CREATE TABLE purchases (
    id       integer PRIMARY KEY,
    customer text    NOT NULL,
    total    numeric NOT NULL
);

INSERT INTO purchases VALUES
    (1, 'Joe',   5),
    (2, 'Sally', 3),
    (3, 'Joe',   2),
    (4, 'Sally', 1);
```

---

## Solution 1 — `DISTINCT ON` (canonical PostgreSQL)

```sql
SELECT DISTINCT ON (customer)
    id,
    customer,
    total
FROM purchases
ORDER BY customer, total DESC;
```

`DISTINCT ON (customer)` keeps only the first row of each `customer` group **as defined by the `ORDER BY`**. The `ORDER BY` must start with the same expression(s) as `DISTINCT ON`, then add the tie-breaking column(s). Here `total DESC` means the highest total survives.

If you need the final result in a different order (e.g. `total DESC` across customers), wrap it:

```sql
SELECT *
FROM (
    SELECT DISTINCT ON (customer)
        id, customer, total
    FROM purchases
    ORDER BY customer, total DESC
) sub
ORDER BY total DESC;
```

**EXPLAIN note:** On small tables this is a Sort + Unique. On a large table with an index on `(customer, total DESC)`, PostgreSQL can satisfy it with an Index Scan and skip the sort entirely.

---

## Solution 2 — Window function `ROW_NUMBER()`

```sql
SELECT id, customer, total
FROM (
    SELECT
        id,
        customer,
        total,
        ROW_NUMBER() OVER (
            PARTITION BY customer
            ORDER BY total DESC
        ) AS rn
    FROM purchases
) ranked
WHERE rn = 1;
```

`ROW_NUMBER()` assigns 1 to the row with the highest `total` in each `customer` partition. The outer `WHERE rn = 1` filters to winners.

**Tie-breaking variants:**
- `ROW_NUMBER()` — picks exactly one row (non-deterministic on ties unless you add a tiebreaker like `id`).
- `RANK()` — returns *all* tied rows at rank 1 — may return multiple rows per customer.
- For deterministic tie-breaking, add `id` as secondary sort: `ORDER BY total DESC, id ASC`.

---

## Solution 3 — Lateral join (explicit, composable)

```sql
SELECT p.*
FROM (SELECT DISTINCT customer FROM purchases) c
CROSS JOIN LATERAL (
    SELECT id, customer, total
    FROM purchases
    WHERE customer = c.customer
    ORDER BY total DESC
    LIMIT 1
) p;
```

The lateral subquery runs once per distinct customer and fetches the top row. With an index on `(customer, total DESC)`, each invocation is a single Index Scan. This pattern composes naturally when you need top-N — just change `LIMIT 1` to `LIMIT N`.

---

## Recommended Index

```sql
CREATE INDEX purchases_customer_total_idx
    ON purchases (customer, total DESC)
    INCLUDE (id);
```

The `(customer, total DESC)` prefix satisfies the `ORDER BY` in all three solutions. `INCLUDE (id)` makes it a covering index, allowing the planner to answer the query entirely from the index without a heap fetch.

---

## Trade-offs

| Approach | Readability | Plan efficiency | Tie behaviour | Top-N (>1) |
|---|---|---|---|---|
| `DISTINCT ON` | High (PostgreSQL idiom) | Best with supporting index | One row, arbitrary on ties unless `ORDER BY` is deterministic | No |
| `ROW_NUMBER()` | Medium | Materialises all rows; window sort required | One row, deterministic if tiebreaker added | Yes — change `rn = 1` to `rn <= N` |
| Lateral `LIMIT 1` | High (explicit) | Best with supporting index; one seek per group | One row, deterministic | Yes — change `LIMIT 1` to `LIMIT N` |

**Recommended default:** `DISTINCT ON` for the single-top-row case in PostgreSQL — it is native syntax, the planner understands it well, and a `(customer, total DESC)` index makes it essentially free. Switch to the lateral pattern the moment you need top-N > 1.
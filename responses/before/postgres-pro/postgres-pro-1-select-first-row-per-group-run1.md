<!-- before / postgres-pro / postgres-pro-1-select-first-row-per-group / run 1 -->

**Duration**: 47.9s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the postgres-pro agent's answer:

---

## Setup

```sql
CREATE TABLE purchases (
    id       integer PRIMARY KEY,
    customer text    NOT NULL,
    total    numeric NOT NULL
);

INSERT INTO purchases (id, customer, total) VALUES
    (1, 'Joe',   5),
    (2, 'Sally', 3),
    (3, 'Joe',   2),
    (4, 'Sally', 1);
```

---

## Approach 1: `DISTINCT ON` (PostgreSQL-specific, most idiomatic)

```sql
SELECT DISTINCT ON (customer)
    id,
    customer,
    total
FROM purchases
ORDER BY customer, total DESC;
```

**Result:**

| id | customer | total |
|----|----------|-------|
| 1  | Joe      | 5     |
| 2  | Sally    | 3     |

`DISTINCT ON (customer)` keeps exactly one row per unique value of `customer`. The row kept is always the **first row** in the `ORDER BY` sequence for that group. By sorting `total DESC`, the highest-total row sorts first within each customer partition.

**Critical rule:** The `ORDER BY` clause must begin with the same expressions listed in `DISTINCT ON`. You can then append additional sort columns to control which row within each group is selected.

**Tie-breaking** — add a secondary sort for stable results:

```sql
SELECT DISTINCT ON (customer)
    id, customer, total
FROM purchases
ORDER BY customer, total DESC, id ASC;  -- id ASC picks the earliest row on a tie
```

**Supporting index:**

```sql
CREATE INDEX idx_purchases_customer_total ON purchases (customer, total DESC);
```

With this index, PostgreSQL executes the query as a fast index scan with no sort step.

---

## Approach 2: Window Function with `ROW_NUMBER()`

```sql
SELECT id, customer, total
FROM (
    SELECT
        id,
        customer,
        total,
        ROW_NUMBER() OVER (
            PARTITION BY customer
            ORDER BY total DESC, id ASC
        ) AS rn
    FROM purchases
) ranked
WHERE rn = 1;
```

`ROW_NUMBER()` assigns a sequential integer to each row within each `customer` partition. The outer query filters to only rank `1` — the highest-total purchase.

If you want **all tied rows** returned instead, use `RANK()`:

```sql
SELECT id, customer, total
FROM (
    SELECT id, customer, total,
           RANK() OVER (PARTITION BY customer ORDER BY total DESC) AS rnk
    FROM purchases
) ranked
WHERE rnk = 1;
```

---

## Approach 3: `NOT EXISTS` Correlated Subquery

```sql
SELECT p.id, p.customer, p.total
FROM purchases p
WHERE NOT EXISTS (
    SELECT 1
    FROM purchases p2
    WHERE p2.customer = p.customer
      AND p2.total > p.total
);
```

Reads as plain English: "give me a purchase where no other purchase by the same customer has a higher total." Naturally returns all tied rows.

**Classic `MAX()` self-join variant:**

```sql
SELECT p.id, p.customer, p.total
FROM purchases p
INNER JOIN (
    SELECT customer, MAX(total) AS max_total
    FROM purchases
    GROUP BY customer
) agg ON p.customer = agg.customer
       AND p.total   = agg.max_total;
```

---

## Performance Summary

| Approach | Speed | Returns Ties? | Best Used When |
|---|---|---|---|
| `DISTINCT ON` | Fastest (single pass, index-friendly) | No (one row per group) | PostgreSQL-only, want exactly one row per group |
| `ROW_NUMBER()` | Fast (single pass) | No (use `RANK()` for ties) | Need flexible ranking, portability, or complex criteria |
| `NOT EXISTS` | Slower on large tables | Yes (all tied rows) | Small tables, or when ties must be included |
| `MAX()` self-join | Moderate (two scans + join) | Yes (all tied rows) | Explicit aggregation aids readability |

---

## Recommendation

**Reach for `DISTINCT ON` first** in any PostgreSQL-only codebase — it is the most concise, idiomatic, and typically the fastest option when paired with a `(customer, total DESC)` index.

Use **`ROW_NUMBER()`** when you need portability across database engines, need `RANK()`/`DENSE_RANK()` semantics, or are embedding the ranking logic inside a larger analytical query.

Use **`NOT EXISTS`** or the **`MAX()` self-join** when returning all tied rows is the correct business requirement and the table is small enough that a correlated scan is not a bottleneck.
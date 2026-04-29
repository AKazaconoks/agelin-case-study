<!-- before / postgres-pro / postgres-pro-1-select-first-row-per-group / run 3 -->

**Duration**: 66.8s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 66.78s > 60s

---
Here is the full answer from the **postgres-pro** agent:

---

# Selecting the First Row per GROUP BY Group in PostgreSQL

This is one of the most common PostgreSQL questions, and PostgreSQL has several excellent solutions — each with different trade-offs.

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

## Approach 1: `DISTINCT ON` (PostgreSQL-Specific, Usually Best)

The idiomatic PostgreSQL solution. `DISTINCT ON (expr)` keeps only the first row for each distinct value of the expression, after `ORDER BY` determines which row is "first."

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

**How it works:**
- `DISTINCT ON (customer)` declares the grouping key.
- `ORDER BY customer, total DESC` — `customer` must appear first (matching `DISTINCT ON`), and `total DESC` picks the highest total within each group.

**Stable tiebreaker:**
```sql
SELECT DISTINCT ON (customer)
    id, customer, total
FROM purchases
ORDER BY customer, total DESC, id ASC;
```

**Re-ordering the final output** (since `customer` must lead `ORDER BY`, wrap in a subquery):
```sql
SELECT *
FROM (
    SELECT DISTINCT ON (customer)
        id, customer, total
    FROM purchases
    ORDER BY customer, total DESC
) ranked
ORDER BY total DESC;
```

---

## Approach 2: Window Functions (`ROW_NUMBER` / `RANK`)

The ANSI SQL standard approach, portable across databases.

### `ROW_NUMBER` — exactly one row per group

```sql
WITH ranked_purchases AS (
    SELECT
        id,
        customer,
        total,
        ROW_NUMBER() OVER (
            PARTITION BY customer
            ORDER BY total DESC, id ASC
        ) AS rn
    FROM purchases
)
SELECT id, customer, total
FROM ranked_purchases
WHERE rn = 1;
```

### `RANK` — returns all tied rows at the maximum

Use `RANK` when you want **every row sharing the max value**, not just one arbitrary winner.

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

---

## Approach 3: Correlated Subquery

```sql
SELECT p.id, p.customer, p.total
FROM purchases p
WHERE p.total = (
    SELECT MAX(p2.total)
    FROM purchases p2
    WHERE p2.customer = p.customer
);
```

> Note: Returns multiple rows on ties. Scales poorly (O(rows × groups)) on large tables.

---

## Approach 4: `LATERAL` Join

Especially powerful for **top-N per group** (just change `LIMIT 1` to `LIMIT N`):

```sql
SELECT p.*
FROM (SELECT DISTINCT customer FROM purchases) customers
CROSS JOIN LATERAL (
    SELECT id, customer, total
    FROM purchases
    WHERE customer = customers.customer
    ORDER BY total DESC, id ASC
    LIMIT 1
) p;
```

---

## Performance and Indexing

The key index for all approaches:

```sql
CREATE INDEX idx_purchases_customer_total
    ON purchases (customer, total DESC);
```

| Approach | Execution Plan | Notes |
|---|---|---|
| `DISTINCT ON` | Index Scan (often sort-free with right index) | Very efficient |
| `ROW_NUMBER` | Sort + WindowAgg | Full scan required |
| Correlated Subquery | Nested Loop + Index Scan per group | N+1 pattern, avoid on large tables |
| `LATERAL` | Nested Loop + Index Scan per group | Fastest with index + few groups |

Always verify with:
```sql
EXPLAIN (ANALYZE, BUFFERS) SELECT DISTINCT ON (customer) ...
```

---

## Summary: Which to Use and When

| Scenario | Recommended Approach |
|---|---|
| Simple "best row per group," PostgreSQL-only | **`DISTINCT ON`** |
| Need SQL portability across databases | `ROW_NUMBER()` window function |
| Need all tied rows at the top | `RANK()` window function |
| Top-N (more than 1) rows per group | `LATERAL` join with `LIMIT N` |
| Complex filtering on the ranked result | CTE with `ROW_NUMBER` |

**General rule:** Default to `DISTINCT ON` for PostgreSQL — it's the most concise, readable, and typically generates the best execution plan. Use `ROW_NUMBER` when you need portability or complex post-filtering, and `LATERAL` when fetching top-N per group with a good index.
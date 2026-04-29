<!-- before / postgres-pro / postgres-pro-3-select-random-rows / run 2 -->

**Duration**: 85.8s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 85.83s > 60s

---
Here is the expert answer from the `postgres-pro` agent:

---

## Selecting Random Rows in PostgreSQL at Scale (500M Rows)

### Why Both Common Approaches Are Problematic

**`WHERE random() < 0.01`**
- Full sequential scan on every row — no index can ever help.
- Result count is non-deterministic (you get "roughly" N rows).
- At 500M rows, you're reading tens of gigabytes of data.

**`ORDER BY random() LIMIT 1000`**
- Assigns a random value to *every* row, then sorts all 500M values.
- Almost certainly spills to disk. Can take many minutes.
- **Avoid this entirely** on any table larger than a few million rows.

---

### Production-Grade Methods

#### 1. `TABLESAMPLE SYSTEM_ROWS` — Best General Choice

```sql
CREATE EXTENSION IF NOT EXISTS tsm_system_rows;

SELECT * FROM big_table TABLESAMPLE SYSTEM_ROWS(1000);
-- Exact count, page-level speed, reproducible:
SELECT * FROM big_table TABLESAMPLE SYSTEM_ROWS(1000) REPEATABLE(42);
```

Ships with PostgreSQL (`contrib`), exact row count, very fast (skips most pages).

#### 2. `TABLESAMPLE SYSTEM` vs `BERNOULLI` (built-in, 9.5+)

```sql
-- SYSTEM: page-level sampling — extremely fast, slight correlation bias
SELECT * FROM big_table TABLESAMPLE SYSTEM(0.1);

-- BERNOULLI: true row-level uniform — full scan, but better than ORDER BY random()
SELECT * FROM big_table TABLESAMPLE BERNOULLI(0.1);
```

| | SYSTEM | BERNOULLI |
|---|---|---|
| Speed | Very fast (skips pages) | Slow (reads all pages) |
| Uniformity | Page-biased | Row-level uniform |
| Reproducible | Yes (`REPEATABLE`) | Yes (`REPEATABLE`) |

#### 3. Index-Based Random Offset (Single Row, Fastest Possible)

Requires a dense integer primary key:

```sql
SELECT * FROM big_table
WHERE id >= (SELECT floor(random() * MAX(id))::bigint FROM big_table)
ORDER BY id
LIMIT 1;
```

Uses the B-tree index — effectively O(log N). Trade-off: biased toward dense ID ranges if gaps exist.

#### 4. Materialized View (Best for Repeated Sampling)

```sql
CREATE MATERIALIZED VIEW big_table_ids AS
SELECT id FROM big_table ORDER BY random();

-- Subsequent queries are fast:
SELECT t.* FROM big_table t
JOIN (SELECT id FROM big_table_ids LIMIT 1000) s ON t.id = s.id;

REFRESH MATERIALIZED VIEW CONCURRENTLY big_table_ids;
```

---

### Comparison Table

| Method | Speed | Uniformity | Exact Count |
|---|---|---|---|
| `WHERE random() < p` | Slow | Good | No |
| `ORDER BY random() LIMIT N` | Very slow | Excellent | Yes |
| `TABLESAMPLE SYSTEM(p)` | Very fast | Page-biased | No |
| `TABLESAMPLE BERNOULLI(p)` | Slow | Excellent | No |
| `TABLESAMPLE SYSTEM_ROWS(N)` | Very fast | Page-biased | Yes |
| Random PK + index | Extremely fast | Gap-biased | ~Yes |
| Materialized ID view | Fast (after setup) | Excellent | Yes |

---

### Bonus: Fast Approximate Row Count

Avoid `SELECT COUNT(*) FROM big_table` — it's a full scan. Use planner stats instead:

```sql
SELECT reltuples::bigint AS estimated_row_count
FROM pg_class
WHERE relname = 'big_table';
```

Returns in microseconds, accurate within a few percent after `ANALYZE`.

---

**Bottom line:** Use `TABLESAMPLE SYSTEM_ROWS(1000)` for most cases. Use `BERNOULLI` or a materialized view when statistical uniformity is critical. Never use `ORDER BY random()` on a large table.
<!-- after / postgres-pro / postgres-pro-3-select-random-rows / run 1 -->

**Duration**: 72.8s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 72.79s > 60s

---
Here is the expert answer from the `postgres-pro` agent:

---

## Selecting Random Rows from a 500M-Row Table in PostgreSQL

### 1. How Each Approach Works Internally

**`WHERE random() < 0.01`**

PostgreSQL evaluates `random()` once per row during a sequential scan. Each row is independently included with the given probability. At 500M rows this is a full seq scan — every data page is read — but rows are streamed as they qualify, so memory overhead is minimal. Expected result count is `500M * 0.01 = 5M` rows, but the actual count varies each run.

**`ORDER BY random() LIMIT 1000`**

PostgreSQL must assign a random value to *every* row, then sort all 500M values to find the top 1000. The sort will spill to disk. You are reading every page of a 500M-row table *and* performing an external merge sort. On NVMe this can still take many minutes.

---

### 2. Why `ORDER BY random()` Is Slow at Scale

The planner has no choice but to materialize a random value for every row before it can determine which 1000 are smallest. There is no index that can satisfy `ORDER BY random()`, so the plan is always:

```
Sort (cost=very_high) → Seq Scan on table
```

With default `work_mem = 4MB`, this immediately spills to disk. Even at `work_mem = 1GB` (8 bytes × 500M ≈ 4 GB needed), it still spills. Execution time scales linearly with table size.

**Use this approach only on tables with at most a few hundred thousand rows.**

---

### 3. Why `WHERE random() < p` Is Better But Imprecise

This is a probabilistic filter applied during the seq scan — no sort, no materialization. The tradeoff: you cannot specify an exact result count. `WHERE random() < 0.01` gives you *approximately* 1% of rows, but the actual count follows a binomial distribution.

To target approximately N rows: set `p = N / table_row_count`. You still cannot guarantee exactly N rows.

**Still a full seq scan.** The advantage over `ORDER BY random()` is the absence of the sort phase.

---

### 4. `TABLESAMPLE` (PostgreSQL 9.5+)

`TABLESAMPLE` is the right tool for large-table sampling. Two methods ship with PostgreSQL:

**`BERNOULLI(p)`**

```sql
SELECT * FROM table TABLESAMPLE BERNOULLI(1);  -- ~1% of rows
```

- Reads every data page but probabilistically skips individual rows (evaluated per-tuple).
- Statistically uniform sample across the heap.
- Still a full page scan; no IO savings on a cold cache.

**`SYSTEM(p)`**

```sql
SELECT * FROM table TABLESAMPLE SYSTEM(1);  -- ~1% of pages
```

- Selects random *pages* rather than random rows; all rows on a chosen page are included.
- Dramatically faster — only ~1% of pages are read from disk.
- **Not row-uniform.** If data has physical ordering correlation (e.g., inserted in time order), the sample will be biased toward time clusters.

**Key difference:** `BERNOULLI` samples rows; `SYSTEM` samples blocks. `SYSTEM` is much faster (IO proportional to `p%` of the table), while `BERNOULLI` is statistically cleaner but reads all pages.

---

### 5. `tsm_system_rows` — Exact Row Count via TABLESAMPLE

The `tsm_system_rows` extension, bundled with PostgreSQL (`contrib`), gives you an exact row count with block-level sampling speed:

```sql
CREATE EXTENSION IF NOT EXISTS tsm_system_rows;

SELECT * FROM table TABLESAMPLE SYSTEM_ROWS(1000);
```

This returns **exactly 1000 rows**, reading pages randomly until the requested count is collected. On a 500M-row table with 100 rows/page, fetching 1000 rows reads roughly 10 pages.

**Caveat:** Like `SYSTEM`, physical clustering bias applies.

---

### 6. The "Random Primary Key" Trick

If your table has a dense integer primary key:

```sql
SELECT *
FROM table
WHERE id >= (
    SELECT floor(random() * (SELECT max(id) FROM table))::bigint
)
ORDER BY id
LIMIT 1000;
```

**Why it can be fast:** Only ~1000 rows are read via the index — no seq scan, no sort.

**Caveats:**
- **Sequence gaps.** Deleted rows leave gaps; distribution becomes non-uniform.
- **Edge clustering.** `LIMIT 1000` always takes 1000 *consecutive* IDs — not a random sample.
- Works well for `LIMIT 1`; degrades for larger N.

---

### 7. Summary Recommendation for a 500M-Row Table

| Method | Exact count | IO cost | Uniform | Recommended for |
|---|---|---|---|---|
| `ORDER BY random() LIMIT N` | Yes | Full scan + sort spill | Yes | **Never** at 500M rows |
| `WHERE random() < p` | No | Full scan | Yes | Acceptable when approx count is fine |
| `TABLESAMPLE BERNOULLI(p)` | No | Full scan | Yes (row-level) | Statistical correctness over speed |
| `TABLESAMPLE SYSTEM(p)` | No | ~p% of pages | Approximate | **Best general-purpose fast sample** |
| `SYSTEM_ROWS(N)` (tsm_system_rows) | Yes | ~N/density pages | Approximate | **Best when exact count required** |
| Random PK trick | Yes | Index scan only | Biased (gaps) | Single random row lookup |

**Recommended approach for 500M rows:**

- **Need approximate N rows fast:** `TABLESAMPLE SYSTEM(p)` — reads only a fraction of pages, sub-second on any reasonable storage.
- **Need exact N rows fast:** `CREATE EXTENSION tsm_system_rows;` then `SELECT ... TABLESAMPLE SYSTEM_ROWS(1000);` — reads the minimum pages needed to collect exactly N rows.
- **Need true statistical uniformity:** `TABLESAMPLE BERNOULLI(p)` — accept the full page scan cost.
- **Never** use `ORDER BY random()` on a table this large.

For most production use cases on a 500M-row table, **`SYSTEM_ROWS(N)`** is the right default: exact count, minimal IO, ships with PostgreSQL, no schema changes required.
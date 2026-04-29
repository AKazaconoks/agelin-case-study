<!-- after / postgres-pro / postgres-pro-3-select-random-rows / run 3 -->

**Duration**: 86.9s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 86.91s > 60s

---
Here is the full answer from the `postgres-pro` agent:

---

## Diagnosis

Both original approaches force a full scan of 500 million rows. At that scale, either will take tens of seconds to minutes. The root causes differ: one materializes and sorts the entire table, the other avoids sorting but still reads every page. Neither is acceptable for interactive use.

---

## 1. The Two Original Approaches

### `WHERE random() < 0.01`

- PostgreSQL evaluates `random()` once per row during a sequential scan.
- **Output cardinality is non-deterministic**: you get *roughly* 1% of rows (binomial distribution). On 500M rows you expect ~5M rows — likely not what you want.
- **Full sequential scan**: every 8 KB page must be read (~46 GB at 100 bytes/row).
- Adding `LIMIT 1000` does **not** help — the WHERE clause is not indexable, so Postgres must evaluate every row even after finding 1000 matches.

### `ORDER BY random() LIMIT 1000`

- `random()` is called once per row — same full sequential scan.
- Then all 500M generated sort keys must be sorted (O(N log N)). This **will spill to disk** (`Sort Method: external merge`), consuming temp space on top of the full scan.
- Returns exactly 1000 rows — the only practical advantage.
- **This is strictly worse** than the first approach for large tables: it adds a disk-spilling sort on top of the same full scan.

---

## 2. EXPLAIN ANALYZE Characteristics

**`WHERE random() < 0.01`:**
```
Seq Scan on table  (cost=...)
  Filter: (random() < 0.01)
  Rows Removed by Filter: ~495000000   ← read everything
```

**`ORDER BY random() LIMIT 1000`:**
```
Limit  (...)
  -> Sort  (...)
        Sort Key: (random())
        Sort Method: external merge  Disk: XXXXX kB   ← spill to disk
        -> Seq Scan on table  (...)
```
The `external merge Disk:` line is the death knell.

---

## 3. Better Alternatives

### `TABLESAMPLE SYSTEM(p)` — Best Default

```sql
SELECT * FROM table TABLESAMPLE SYSTEM(1);       -- ~1% of rows
SELECT * FROM table TABLESAMPLE SYSTEM(1) REPEATABLE (42);  -- deterministic
```

- Operates at the **page level**: randomly selects a fraction of 8 KB pages and returns all rows on those pages.
- **Does not read unselected pages** — I/O is proportional to the sample size, not the table size. Extremely fast.
- **Caveat**: rows on the same page are always selected together (clustering bias). Fine for analytics, but review for security-sensitive auditing.
- Available since PostgreSQL 9.5.

### `TABLESAMPLE BERNOULLI(p)` — True Row-Level Sampling

```sql
SELECT * FROM table TABLESAMPLE BERNOULLI(1);
```

- Each row included independently — statistically equivalent to `WHERE random() < p/100`.
- Still reads every page (must visit each to decide on rows). Modestly faster than the WHERE form, but still a full-table read.
- Use when clustering bias is unacceptable and you can tolerate the scan cost.

### Keyset / Primary-Key Sampling — Fast + Exact Count

For a dense integer primary key:

```sql
SELECT *
FROM table
WHERE id >= floor(random() * (SELECT max(id) FROM table))::bigint
ORDER BY id
LIMIT 1000;
```

- Each lookup uses an **Index Scan** — sub-millisecond per probe.
- **Gap caveat**: sparse id spaces (many deletes) cause skew. Oversample then deduplicate to mitigate.
- Does not work well with UUIDs or non-sequential keys.

### Pre-shuffled Column — Best for Repeated Queries

```sql
ALTER TABLE table ADD COLUMN rand_key float DEFAULT random();
CREATE INDEX table_rand_key_idx ON table (rand_key);

-- Then sample with:
SELECT * FROM table WHERE rand_key >= random() ORDER BY rand_key LIMIT 1000;
```

- Uses an index range scan — O(sample size) I/O.
- Periodically re-randomize a fraction of rows on write-heavy tables.

---

## 4. Trade-off Summary

| Approach | Scan Cost | Sort Cost | Bias | Exact Count |
|---|---|---|---|---|
| `WHERE random() < p` | Full table | None | None | No |
| `ORDER BY random() LIMIT N` | Full table | O(N log N) + spill | None | Yes |
| `TABLESAMPLE SYSTEM(p)` | O(p%) pages | None | Page-level | No |
| `TABLESAMPLE BERNOULLI(p)` | Full table | None | None | No |
| Keyset random | O(N) index seeks | None | Gap skew | Yes |
| Pre-shuffled column | O(N) index range | None | Minimal | Approx |

---

## 5. Recommendation

1. **Default choice: `TABLESAMPLE SYSTEM(p)`** — avoids a full scan entirely, trivially fast at 500M rows. Clustering bias is acceptable for nearly all analytical workloads.
2. **Need exact N rows + dense integer PK: keyset approach** — index seeks only, no bias issue with mild oversampling.
3. **Need true independent sampling + offline batch: `TABLESAMPLE BERNOULLI(p)`** — statistically clean but still a full read.
4. **Repeated high-frequency sampling: pre-shuffled column** — index range scan, highly efficient.
5. **Never use `ORDER BY random()`** on large tables. Full scan + disk-spilling sort — worst of both worlds.
6. **Avoid `WHERE random() < p`** at this scale unless a prior index filter already reduces the working set drastically.

> **Note:** `TABLESAMPLE` percent is 0–100, not a fraction. `SYSTEM(0.01)` = 0.01%, not 1%. Also run `VACUUM` regularly — dead tuples still occupy pages and inflate `SYSTEM` samples on write-heavy tables.
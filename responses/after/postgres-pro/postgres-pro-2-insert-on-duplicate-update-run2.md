<!-- after / postgres-pro / postgres-pro-2-insert-on-duplicate-update / run 2 -->

**Duration**: 49.2s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
## PostgreSQL Multi-Row Upsert: `INSERT ... ON CONFLICT DO UPDATE`

PostgreSQL 9.5 introduced native upsert via `ON CONFLICT`. The MySQL `ON DUPLICATE KEY UPDATE` maps directly to `ON CONFLICT (conflict_target) DO UPDATE SET …`.

---

### Basic Syntax

```sql
INSERT INTO table_name (id, field, field2)
VALUES (1, 'A', 'X'),
       (2, 'B', 'Y'),
       (3, 'C', 'Z')
ON CONFLICT (id) DO UPDATE
  SET field  = EXCLUDED.field,
      field2 = EXCLUDED.field2;
```

This is a direct translation of your MySQL snippet. All three rows are sent in one statement; PostgreSQL inserts each row that does not conflict and updates each row that does.

---

### The `EXCLUDED` Table Alias

`EXCLUDED` is a special pseudo-table automatically available in the `DO UPDATE SET` clause. It holds the row that *would have been inserted* — i.e. the incoming values from `VALUES (…)`. This is the PostgreSQL equivalent of MySQL's `VALUES(col)` function.

```sql
-- EXCLUDED.field   → the new value from the VALUES list
-- table_name.field → the existing value already in the table

ON CONFLICT (id) DO UPDATE
  SET field  = EXCLUDED.field,       -- overwrite with incoming value
      field2 = EXCLUDED.field2;      -- overwrite with incoming value
```

You can mix `EXCLUDED` with the existing row for conditional logic:

```sql
ON CONFLICT (id) DO UPDATE
  SET field  = EXCLUDED.field,
      -- Only update field2 if the incoming value is not null
      field2 = COALESCE(EXCLUDED.field2, table_name.field2);
```

---

### Conflict Target: Column vs. Constraint Name

You must tell PostgreSQL *which* unique constraint defines a conflict. There are two forms:

```sql
-- 1. By column name (requires that column to have a UNIQUE or PRIMARY KEY constraint)
ON CONFLICT (id) DO UPDATE SET …

-- 2. By constraint name (useful for composite or named constraints)
ON CONFLICT ON CONSTRAINT table_name_pkey DO UPDATE SET …
```

If the table has no unique index on the targeted column(s), PostgreSQL will raise an error at runtime — not at parse time.

---

### `DO NOTHING` vs. `DO UPDATE`

```sql
-- Silently skip conflicting rows; existing rows are untouched
INSERT INTO table_name (id, field, field2)
VALUES (1, 'A', 'X'), (2, 'B', 'Y')
ON CONFLICT (id) DO NOTHING;

-- Overwrite conflicting rows
INSERT INTO table_name (id, field, field2)
VALUES (1, 'A', 'X'), (2, 'B', 'Y')
ON CONFLICT (id) DO UPDATE
  SET field  = EXCLUDED.field,
      field2 = EXCLUDED.field2;
```

Prefer specifying the conflict target explicitly — omitting it suppresses conflicts from *any* unique constraint on the table, which can hide bugs.

---

### Returning Modified Rows (Bonus)

`RETURNING` works on upserts and is useful for getting back generated ids or computed columns:

```sql
INSERT INTO table_name (id, field, field2)
VALUES (1, 'A', 'X'), (2, 'B', 'Y'), (3, 'C', 'Z')
ON CONFLICT (id) DO UPDATE
  SET field  = EXCLUDED.field,
      field2 = EXCLUDED.field2
RETURNING id, field, field2;
```

Distinguish inserts from updates in the result with `xmax`:

```sql
RETURNING id,
          (xmax = 0) AS was_inserted;  -- true = inserted, false = updated
```

---

### Pre-9.5: The CTE Pattern

If stuck on PostgreSQL 9.4 or earlier (no native upsert), the standard workaround was:

```sql
WITH
  input_rows(id, field, field2) AS (
    VALUES (1, 'A', 'X'), (2, 'B', 'Y'), (3, 'C', 'Z')
  ),
  ins AS (
    INSERT INTO table_name (id, field, field2)
    SELECT * FROM input_rows
    ON CONFLICT DO NOTHING
    RETURNING id
  )
UPDATE table_name t
  SET field  = ir.field,
      field2 = ir.field2
FROM input_rows ir
WHERE t.id = ir.id
  AND t.id NOT IN (SELECT id FROM ins);
```

This has a small race condition under high concurrency. On PostgreSQL 9.5+ there is no reason to use it — `ON CONFLICT DO UPDATE` is atomic and race-condition-free.

---

### Key Caveats

- **Conflict target is mandatory for `DO UPDATE`.** Omitting it is only valid with `DO NOTHING`.
- **The targeted column(s) must have a unique index or primary key.** No implicit deduplication on arbitrary columns.
- **`EXCLUDED` is scoped to the `DO UPDATE` clause only.**
- **`DO UPDATE` takes a row-level lock** on the conflicting row — relevant for high-concurrency workloads.
- **`DO UPDATE` counts as an update in `pg_stat_user_tables`**, triggering tuple bloat and autovacuum churn. If most upserts are actual inserts, `DO NOTHING` avoids that overhead.
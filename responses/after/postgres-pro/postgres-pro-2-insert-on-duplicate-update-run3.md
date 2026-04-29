<!-- after / postgres-pro / postgres-pro-2-insert-on-duplicate-update / run 3 -->

**Duration**: 42.5s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
## PostgreSQL Upsert: `INSERT ... ON CONFLICT`

PostgreSQL 9.5+ has native upsert via `ON CONFLICT`. The MySQL `ON DUPLICATE KEY UPDATE` maps directly to it.

---

### 1. Basic single-row upsert

```sql
INSERT INTO table_name (id, field, field2)
VALUES (1, 'A', 'X')
ON CONFLICT (id)
DO UPDATE SET
    field  = EXCLUDED.field,
    field2 = EXCLUDED.field2;
```

`EXCLUDED` is a pseudo-table that holds the row you *tried* to insert — it's how you reference the incoming values inside `DO UPDATE SET`.

---

### 2. Multi-row upsert (direct equivalent to your MySQL query)

```sql
INSERT INTO table_name (id, field, field2)
VALUES
    (1, 'A', 'X'),
    (2, 'B', 'Y'),
    (3, 'C', 'Z')
ON CONFLICT (id)
DO UPDATE SET
    field  = EXCLUDED.field,
    field2 = EXCLUDED.field2;
```

This is a single atomic statement — all rows processed in one round-trip.

---

### 3. `DO UPDATE SET` vs `DO NOTHING`

**`DO UPDATE SET`** — update specific columns when the row already exists:
```sql
INSERT INTO products (sku, name, price)
VALUES ('ABC-1', 'Widget', 9.99)
ON CONFLICT (sku)
DO UPDATE SET
    name  = EXCLUDED.name,
    price = EXCLUDED.price;
```

**`DO NOTHING`** — silently skip duplicates with no error:
```sql
INSERT INTO products (sku, name, price)
VALUES ('ABC-1', 'Widget', 9.99)
ON CONFLICT (sku)
DO NOTHING;
```

---

### 4. Important caveats

**Conflict target must reference a unique constraint or index.** The column(s) in `ON CONFLICT (...)` must have a `UNIQUE` or `PRIMARY KEY` constraint, or you can reference the constraint by name:

```sql
ON CONFLICT ON CONSTRAINT products_sku_key DO UPDATE SET ...
```

**`EXCLUDED` vs the existing row.** Inside `DO UPDATE SET`, bare column names (e.g. `events.updated_at`) refer to the *existing* row. `EXCLUDED.col` is the incoming blocked row. Conditional updates are supported:

```sql
INSERT INTO events (id, payload, updated_at)
VALUES (42, '{"v":2}', now())
ON CONFLICT (id)
DO UPDATE SET
    payload    = EXCLUDED.payload,
    updated_at = EXCLUDED.updated_at
WHERE EXCLUDED.updated_at > events.updated_at;
```

**`RETURNING` works normally** and returns the final row regardless of insert vs update:
```sql
INSERT INTO table_name (id, field, field2)
VALUES (1, 'A', 'X')
ON CONFLICT (id)
DO UPDATE SET field = EXCLUDED.field
RETURNING id, field;
```

---

### 5. Pre-9.5 (PostgreSQL < 9.5)

Before `ON CONFLICT` (shipped 2016), a CTE-based approach was common:

```sql
WITH input_rows (id, field, field2) AS (
    VALUES (1, 'A', 'X'), (2, 'B', 'Y')
),
ins AS (
    INSERT INTO table_name (id, field, field2)
    SELECT * FROM input_rows
    ON CONFLICT DO NOTHING
    RETURNING id
)
UPDATE table_name
SET    field  = input_rows.field,
       field2 = input_rows.field2
FROM   input_rows
WHERE  table_name.id = input_rows.id
  AND  table_name.id NOT IN (SELECT id FROM ins);
```

If you're on any modern PostgreSQL, just use `ON CONFLICT` directly.

---

### Summary

| Goal | Syntax |
|---|---|
| Insert or update | `ON CONFLICT (col) DO UPDATE SET col = EXCLUDED.col` |
| Insert or skip | `ON CONFLICT (col) DO NOTHING` |
| Conditional update | `DO UPDATE SET ... WHERE EXCLUDED.col > table.col` |
| By constraint name | `ON CONFLICT ON CONSTRAINT constraint_name` |
| Get result back | Append `RETURNING *` |
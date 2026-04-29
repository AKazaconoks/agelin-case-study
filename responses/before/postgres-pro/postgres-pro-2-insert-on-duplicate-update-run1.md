<!-- before / postgres-pro / postgres-pro-2-insert-on-duplicate-update / run 1 -->

**Duration**: 42.1s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the answer from the `postgres-pro` agent:

---

## PostgreSQL Upsert: `INSERT ... ON CONFLICT`

PostgreSQL 9.5+ provides native upsert support via `INSERT ... ON CONFLICT`, which is the direct equivalent of MySQL's `INSERT ... ON DUPLICATE KEY UPDATE`.

### Direct Translation of Your MySQL Example

Your MySQL query:

```sql
INSERT INTO table (id, field, field2) VALUES (1, 'A', 'X'), (2, 'B', 'Y'), (3, 'C', 'Z')
ON DUPLICATE KEY UPDATE field=VALUES(field), field2=VALUES(field2);
```

Becomes this in PostgreSQL:

```sql
INSERT INTO table (id, field, field2) VALUES (1, 'A', 'X'), (2, 'B', 'Y'), (3, 'C', 'Z')
ON CONFLICT (id)
DO UPDATE SET field  = EXCLUDED.field,
              field2 = EXCLUDED.field2;
```

Key differences:
- You must **explicitly name the conflict target column(s)** in `ON CONFLICT (id)`.
- Instead of `VALUES(col)`, PostgreSQL uses the special **`EXCLUDED` table alias**, which holds the row that was proposed for insertion but rejected due to the conflict.

---

### Conflict Target Options

```sql
-- Single column (must have UNIQUE or PRIMARY KEY)
ON CONFLICT (id) DO UPDATE SET ...

-- Composite unique key
ON CONFLICT (tenant_id, username) DO UPDATE SET ...

-- Named constraint
ON CONFLICT ON CONSTRAINT accounts_email_key DO UPDATE SET ...
```

---

### Referencing Both Old and New Values

Because `EXCLUDED` holds the *incoming* row and the table name refers to the *existing* row, you can combine both:

```sql
INSERT INTO page_views (page_id, view_count, first_seen, last_seen)
VALUES (42, 1, NOW(), NOW())
ON CONFLICT (page_id)
DO UPDATE SET
    view_count = page_views.view_count + EXCLUDED.view_count,  -- accumulate
    first_seen = page_views.first_seen,                        -- keep original
    last_seen  = EXCLUDED.last_seen;                           -- take newest
```

---

### Other Useful Variants

**Do nothing on conflict:**
```sql
INSERT INTO table (id, field, field2)
VALUES (1, 'A', 'X'), (2, 'B', 'Y')
ON CONFLICT (id) DO NOTHING;
```

**Conditional update** (only update if value actually changed):
```sql
ON CONFLICT (sku)
DO UPDATE SET price = EXCLUDED.price
WHERE products.price IS DISTINCT FROM EXCLUDED.price;
```

> Use `IS DISTINCT FROM` instead of `<>` to correctly handle `NULL` comparisons.

---

### Pre-9.5 Workaround (CTE-based)

If you're on PostgreSQL 9.4 or older (EOL since 2020 — strongly consider upgrading), you need a CTE:

```sql
WITH
  input_rows (id, field, field2) AS (
    VALUES (1, 'A', 'X'), (2, 'B', 'Y'), (3, 'C', 'Z')
  ),
  updated AS (
    UPDATE target_table t
    SET    field  = i.field,
           field2 = i.field2
    FROM   input_rows i
    WHERE  t.id = i.id
    RETURNING t.id
  )
INSERT INTO target_table (id, field, field2)
SELECT id, field, field2
FROM   input_rows
WHERE  id NOT IN (SELECT id FROM updated);
```

Note: this is **not race-condition-safe** under concurrent load; you'd need advisory locks or a retry loop in that case.

---

### Quick Reference

| Concept | MySQL | PostgreSQL |
|---|---|---|
| Upsert clause | `ON DUPLICATE KEY UPDATE` | `ON CONFLICT (...) DO UPDATE SET` |
| Reference incoming value | `VALUES(col)` | `EXCLUDED.col` |
| Reference existing value | Column name directly | `table_name.col` |
| Skip on conflict | Awkward | `ON CONFLICT (...) DO NOTHING` |
| Conflict target required | No (implicit) | **Yes** (column or constraint name) |
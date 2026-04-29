<!-- after / postgres-pro / postgres-pro-2-insert-on-duplicate-update / run 1 -->

**Duration**: 36.1s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
## PostgreSQL Upsert: `INSERT ... ON CONFLICT`

### Core Syntax

PostgreSQL 9.5+ uses `INSERT ... ON CONFLICT` (sometimes called "UPSERT"). The direct equivalent of MySQL's `ON DUPLICATE KEY UPDATE` is:

```sql
INSERT INTO table_name (col1, col2, col3)
VALUES (...)
ON CONFLICT (conflict_target) DO UPDATE SET col = EXCLUDED.col;
```

The key difference from MySQL: **you must name the conflict target explicitly** — either a column (or list of columns) or a constraint name.

---

### Concrete Multi-Row Example

Matching your exact use case:

```sql
INSERT INTO your_table (id, field, field2)
VALUES
    (1, 'A', 'X'),
    (2, 'B', 'Y'),
    (3, 'C', 'Z')
ON CONFLICT (id) DO UPDATE
    SET field  = EXCLUDED.field,
        field2 = EXCLUDED.field2;
```

`EXCLUDED` is a special pseudo-table holding the row that *would have been inserted* — it is the PostgreSQL equivalent of MySQL's `VALUES(col)` function. So `EXCLUDED.field` means "the value proposed for `field` in the conflicting row."

You can also target a named constraint:

```sql
ON CONFLICT ON CONSTRAINT your_table_pkey DO UPDATE
    SET field  = EXCLUDED.field,
        field2 = EXCLUDED.field2;
```

---

### Important Differences from MySQL

| Aspect | MySQL | PostgreSQL |
|---|---|---|
| Conflict target | Implicit (any unique/PK violation) | **Explicit** — column list or constraint name required |
| Proposed value reference | `VALUES(col)` | `EXCLUDED.col` |
| Do-nothing option | `INSERT IGNORE` | `ON CONFLICT (id) DO NOTHING` |
| Conditional update | Not native | Full `WHERE` clause supported on `DO UPDATE` |

PostgreSQL requires an explicit conflict target because a table can have multiple unique constraints, and the planner needs to know which one to arbitrate on. If you specify a column list, those columns must be covered by a unique index or primary key — otherwise PostgreSQL raises an error.

You can also add a `WHERE` clause to make the update conditional, avoiding no-op updates that would bloat the table under MVCC:

```sql
ON CONFLICT (id) DO UPDATE
    SET field  = EXCLUDED.field,
        field2 = EXCLUDED.field2
WHERE your_table.field IS DISTINCT FROM EXCLUDED.field;
```

---

### Pre-9.5 Workaround (historical reference)

Before 9.5, the canonical approach was a writeable CTE:

```sql
WITH
  input_rows (id, field, field2) AS (
    VALUES
      (1, 'A'::text, 'X'::text),
      (2, 'B'::text, 'Y'::text),
      (3, 'C'::text, 'Z'::text)
  ),
  updated AS (
    UPDATE your_table t
    SET    field  = ir.field,
           field2 = ir.field2
    FROM   input_rows ir
    WHERE  t.id = ir.id
    RETURNING t.id
  )
INSERT INTO your_table (id, field, field2)
SELECT ir.id, ir.field, ir.field2
FROM   input_rows ir
WHERE  ir.id NOT IN (SELECT id FROM updated);
```

This is **not race-condition safe** under concurrent load. Use `ON CONFLICT` instead — 9.5 reached end-of-life in 2021, so virtually all production deployments support it.
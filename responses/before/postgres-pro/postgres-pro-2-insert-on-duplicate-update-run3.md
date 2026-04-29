<!-- before / postgres-pro / postgres-pro-2-insert-on-duplicate-update / run 3 -->

**Duration**: 52.4s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
## PostgreSQL Upsert: The Complete Guide for MySQL Migrants

PostgreSQL's upsert feature is handled by the `INSERT ... ON CONFLICT` clause, introduced in PostgreSQL 9.5. It is more explicit and more powerful than MySQL's `ON DUPLICATE KEY UPDATE`, though the syntax differs enough to trip up anyone making the switch.

---

### 1. Core Syntax

```sql
INSERT INTO table_name (column1, column2, ...)
VALUES (value1, value2, ...)
ON CONFLICT (conflict_target)
DO UPDATE SET column1 = EXCLUDED.column1,
              column2 = EXCLUDED.column2;
```

Key differences from MySQL to internalize immediately:

- The clause is `ON CONFLICT`, not `ON DUPLICATE KEY UPDATE`
- You must specify a **conflict target** — the column/constraint that defines what constitutes a duplicate
- New/proposed values are referenced via the special `EXCLUDED` table alias, not `VALUES(col)`

---

### 2. Direct Translation of Your MySQL Example

**MySQL:**
```sql
INSERT INTO table (id, field, field2) VALUES (1, A, X), (2, B, Y), (3, C, Z)
ON DUPLICATE KEY UPDATE field=VALUES(Col1), field2=VALUES(Col2);
```

**PostgreSQL equivalent:**
```sql
INSERT INTO my_table (id, field, field2)
VALUES
    (1, 'A', 'X'),
    (2, 'B', 'Y'),
    (3, 'C', 'Z')
ON CONFLICT (id)
DO UPDATE SET
    field  = EXCLUDED.field,
    field2 = EXCLUDED.field2;
```

The `EXCLUDED` pseudo-table holds the row that was *proposed* for insertion but conflicted. Multi-row upserts work identically to single-row — each conflicting row is handled individually with `EXCLUDED` referring to its specific proposed row.

---

### 3. Specifying the Conflict Target

PostgreSQL requires you to be explicit about *what* constitutes a conflict. You have two options:

**Option A — specify a column:**
```sql
ON CONFLICT (id) DO UPDATE SET ...

-- Composite unique key
ON CONFLICT (user_id, product_id) DO UPDATE SET ...
```

**Option B — specify a named constraint:**
```sql
ON CONFLICT ON CONSTRAINT my_table_pkey DO UPDATE SET ...
```

Find constraint names with:
```sql
SELECT conname FROM pg_constraint
WHERE conrelid = 'my_table'::regclass AND contype IN ('p', 'u');
```

---

### 4. The "Do Nothing" Variant

Silently ignore duplicates (equivalent to MySQL's `INSERT IGNORE`):

```sql
INSERT INTO my_table (id, field, field2)
VALUES (1, 'A', 'X'), (2, 'B', 'Y')
ON CONFLICT (id)
DO NOTHING;
```

---

### 5. Conditional Updates with WHERE

PostgreSQL adds a `WHERE` clause option MySQL lacks entirely:

```sql
INSERT INTO my_table (id, field, field2) VALUES (1, 'A', 'X')
ON CONFLICT (id)
DO UPDATE SET
    field  = EXCLUDED.field,
    field2 = EXCLUDED.field2
WHERE my_table.field IS DISTINCT FROM EXCLUDED.field
   OR my_table.field2 IS DISTINCT FROM EXCLUDED.field2;
```

This avoids unnecessary writes when the data hasn't actually changed. `IS DISTINCT FROM` is the null-safe inequality check in PostgreSQL.

---

### 6. Referencing Existing Row Values

You can reference both the *current* row and `EXCLUDED` in the SET clause:

```sql
INSERT INTO product_views (product_id, view_count) VALUES (42, 1)
ON CONFLICT (product_id)
DO UPDATE SET
    view_count = product_views.view_count + EXCLUDED.view_count;
```

This is ideal for counters and accumulators.

---

### 7. Quick Reference: MySQL vs PostgreSQL

| Concept | MySQL | PostgreSQL |
|---|---|---|
| Main clause | `ON DUPLICATE KEY UPDATE` | `ON CONFLICT (...) DO UPDATE SET` |
| Reference new value | `VALUES(col_name)` | `EXCLUDED.col_name` |
| Reference old value | bare `col_name` | `table_name.col_name` |
| Ignore duplicates | `INSERT IGNORE` | `ON CONFLICT (...) DO NOTHING` |
| Conflict target | Implicit (any unique/PK) | **Explicit** (must name column/constraint) |
| Conditional update | Not supported | `DO UPDATE SET ... WHERE ...` |

---

### Important Notes

- **Conflict target is mandatory for `DO UPDATE`.** Omitting it raises a syntax error. Only `DO NOTHING` can omit the target.
- **Fully atomic.** No need to wrap in a transaction to prevent race conditions — the entire statement is atomic.
- **Requires PostgreSQL 9.5+.** All actively maintained PostgreSQL versions support this.
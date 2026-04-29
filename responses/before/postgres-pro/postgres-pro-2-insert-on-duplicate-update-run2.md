<!-- before / postgres-pro / postgres-pro-2-insert-on-duplicate-update / run 2 -->

**Duration**: 51.4s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the answer from the `postgres-pro` agent:

---

PostgreSQL uses `INSERT ... ON CONFLICT` (often called "upsert") instead of MySQL's `ON DUPLICATE KEY UPDATE`. Here is a thorough breakdown:

---

## 1. Basic Syntax: `INSERT ... ON CONFLICT DO UPDATE`

The PostgreSQL equivalent of your MySQL query is:

```sql
INSERT INTO table (id, field, field2)
VALUES (1, 'A', 'X'),
       (2, 'B', 'Y'),
       (3, 'C', 'Z')
ON CONFLICT (id)
DO UPDATE SET
    field  = EXCLUDED.field,
    field2 = EXCLUDED.field2;
```

Key differences from MySQL:
- `ON CONFLICT (id)` is the **conflict target** — the column(s) that define what counts as a duplicate. This column (or combination) must have a `UNIQUE` or `PRIMARY KEY` constraint.
- `EXCLUDED` is a special pseudo-table referring to the **rejected row**. It is the PostgreSQL equivalent of MySQL's `VALUES(col)`.

---

## 2. Handling Multiple Rows

You can batch as many rows as you need — the `ON CONFLICT` clause applies to every row:

```sql
INSERT INTO products (sku, name, price, stock)
VALUES
    ('ABC-1', 'Widget A', 9.99,  100),
    ('ABC-2', 'Widget B', 14.99, 50),
    ('ABC-3', 'Widget C', 4.99,  200)
ON CONFLICT (sku)
DO UPDATE SET
    name  = EXCLUDED.name,
    price = EXCLUDED.price,
    stock = EXCLUDED.stock;
```

---

## 3. `DO UPDATE` vs. `DO NOTHING`

**`DO UPDATE`** — true upsert; updates the conflicting row:
```sql
INSERT INTO user_scores (user_id, score)
VALUES (42, 150)
ON CONFLICT (user_id)
DO UPDATE SET score = EXCLUDED.score;
```

You can reference the **existing** row's values (via the table name) for more advanced logic:
```sql
-- Keep whichever score is higher
ON CONFLICT (user_id)
DO UPDATE SET score = GREATEST(user_scores.score, EXCLUDED.score);
```

You can also add a conditional `WHERE` to the update:
```sql
ON CONFLICT (user_id)
DO UPDATE SET score = EXCLUDED.score
WHERE EXCLUDED.score > user_scores.score;
```

**`DO NOTHING`** — silently discards the conflicting row, no error raised:
```sql
INSERT INTO user_email_log (user_id, email)
VALUES (1, 'user@example.com')
ON CONFLICT (user_id, email)
DO NOTHING;
```

---

## 4. Important Caveats

**A conflict target is required for `DO UPDATE`.** You can specify it two ways:

```sql
-- By column name (requires a UNIQUE/PK constraint on that column)
ON CONFLICT (id) DO UPDATE SET ...

-- By constraint name
ON CONFLICT ON CONSTRAINT products_sku_key DO UPDATE SET ...
```

**The target column(s) must be covered by a unique index.** If not, PostgreSQL raises an error at query time. Make sure the schema has it:
```sql
CREATE UNIQUE INDEX ON products (sku);
-- or:
ALTER TABLE products ADD CONSTRAINT products_sku_key UNIQUE (sku);
```

**Partial unique indexes are supported** as conflict targets — just include the `WHERE` predicate:
```sql
-- Partial index:
CREATE UNIQUE INDEX active_users_email_idx ON users (email) WHERE active = true;

-- Matching conflict target:
ON CONFLICT (email) WHERE active = true DO UPDATE SET name = EXCLUDED.name;
```

**`EXCLUDED` holds the incoming row's values**, not the current stored values. Use the table name to reference the existing row.

---

## 5. Pre-9.5 Workaround (CTE)

For PostgreSQL older than 9.5 (very rare today), a writeable CTE was the approach — but it has a race condition under concurrent load. For any modern PostgreSQL, always use `INSERT ... ON CONFLICT`.

---

## Quick Reference

| Scenario | Syntax |
|---|---|
| Insert or update (upsert) | `ON CONFLICT (col) DO UPDATE SET col = EXCLUDED.col` |
| Insert or skip silently | `ON CONFLICT DO NOTHING` |
| Conditional update on conflict | `ON CONFLICT (col) DO UPDATE SET ... WHERE ...` |
| Named constraint as target | `ON CONFLICT ON CONSTRAINT constraint_name DO UPDATE SET ...` |
| Partial index as target | `ON CONFLICT (col) WHERE predicate DO UPDATE SET ...` |

The `INSERT ... ON CONFLICT` syntax (available since **PostgreSQL 9.5**) is atomic, safe under concurrent load, and far more expressive than older workarounds.
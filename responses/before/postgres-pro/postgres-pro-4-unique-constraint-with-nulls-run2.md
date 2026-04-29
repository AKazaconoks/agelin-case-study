<!-- before / postgres-pro / postgres-pro-4-unique-constraint-with-nulls / run 2 -->

**Duration**: 54.7s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the full answer from the `postgres-pro` agent:

---

## Why Standard `UNIQUE` Constraints Fail Here

The SQL standard defines `NULL` as an unknown value. Because `NULL` is not equal to anything — including another `NULL` — a standard `UNIQUE` constraint treats every `NULL` as distinct. So two rows where `MenuId IS NULL` are considered to have different values in that column, and both pass the uniqueness check.

This is correct per the SQL standard but is often not what you want when `NULL` means "no value" rather than "unknown value."

---

## Solution 1: Partial Unique Index (Works on PostgreSQL 8.x+)

This is the canonical solution. Create two separate unique indexes: one for rows where `MenuId IS NOT NULL`, and one partial index covering only rows where `MenuId IS NULL`.

```sql
-- Enforces uniqueness when MenuId has a value (standard behavior)
CREATE UNIQUE INDEX uix_favorites_with_menu
    ON Favorites (UserId, RecipeId, MenuId)
    WHERE MenuId IS NOT NULL;

-- Enforces uniqueness when MenuId is absent (the NULL case)
CREATE UNIQUE INDEX uix_favorites_without_menu
    ON Favorites (UserId, RecipeId)
    WHERE MenuId IS NULL;
```

**How it works:** A partial index only indexes rows satisfying its `WHERE` predicate. The second index only contains rows where `MenuId IS NULL`. Since `MenuId` is not even a column in that index, a second attempt to insert the same `(UserId, RecipeId)` with `MenuId IS NULL` hits a genuine duplicate and is rejected.

**`ON CONFLICT` usage** requires spelling out the predicate:

```sql
INSERT INTO Favorites (UserId, RecipeId, MenuId)
VALUES ('<user>', '<recipe>', NULL)
ON CONFLICT (UserId, RecipeId)
    WHERE MenuId IS NULL
DO UPDATE SET RecipeId = EXCLUDED.RecipeId;
```

**Caveats:** Two schema objects instead of one; cannot be the target of a foreign key reference from another table.

---

## Solution 2: `UNIQUE NULLS NOT DISTINCT` (PostgreSQL 15+)

PostgreSQL 15 introduced `NULLS NOT DISTINCT`, which instructs Postgres to treat `NULL` values as equal for the purpose of the uniqueness check:

```sql
-- As a table constraint
ALTER TABLE Favorites
    ADD CONSTRAINT uq_favorites_unique_favorite
    UNIQUE NULLS NOT DISTINCT (UserId, RecipeId, MenuId);

-- Or as an index
CREATE UNIQUE INDEX uix_favorites_unique_favorite
    ON Favorites (UserId, RecipeId, MenuId)
    NULLS NOT DISTINCT;
```

`ON CONFLICT` works naturally without any predicate, and this form **can** be the target of a foreign key reference.

---

## Comparison Summary

| Concern | Partial Index (pre-15) | `NULLS NOT DISTINCT` (PG 15+) |
|---|---|---|
| PostgreSQL version | 8.x+ | 15+ |
| Single schema object | No (two indexes) | Yes |
| Can be FK target | No | Yes |
| `ON CONFLICT` syntax | Requires predicate | Standard |
| Multiple nullable cols | Requires more indexes | One constraint handles all |

---

## Recommendation

- **PostgreSQL 15+**: use `UNIQUE NULLS NOT DISTINCT` — cleaner, one object, works naturally with upserts and FKs.
- **PostgreSQL 14 and earlier**: use the two partial unique indexes — the idiomatic solution for years, fully safe under concurrent load.

**Do not use triggers or application-layer checks for this.** They cannot safely handle concurrent transactions. Both index-based approaches enforce the constraint at the storage engine level.
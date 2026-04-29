<!-- before / postgres-pro / postgres-pro-4-unique-constraint-with-nulls / run 1 -->

**Duration**: 73.6s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 73.59s > 60s

---
Here is the expert answer from the postgres-pro agent:

---

## Why NULL Breaks Standard UNIQUE Constraints

The root cause is SQL standard semantics: `NULL` represents an *unknown* value. Since two unknowns cannot be confirmed equal, `NULL = NULL` evaluates to `NULL` (not `TRUE`). A `UNIQUE` constraint checks for equality among existing rows, so two rows with `NULL` in the same column are never considered duplicates. This is standards-compliant behavior, but usually not what application developers want.

---

## Solution 1: Partial Unique Index (Best for PostgreSQL 9.0+)

The canonical PostgreSQL solution — works all the way back to PG 8.x. Create *two* partial indexes that together enforce exactly the constraint you need:

```sql
-- Enforces uniqueness when a MenuId IS present
CREATE UNIQUE INDEX idx_favorites_unique_with_menu
    ON Favorites (UserId, RecipeId, MenuId)
    WHERE MenuId IS NOT NULL;

-- Enforces uniqueness when MenuId IS NULL (the critical one)
CREATE UNIQUE INDEX idx_favorites_unique_without_menu
    ON Favorites (UserId, RecipeId)
    WHERE MenuId IS NULL;
```

Each row matches exactly one index, and together they close all gaps. Verification:

```sql
-- This NULL row is fine: first NULL for this user+recipe pair
INSERT INTO Favorites VALUES (
    'a0000000-0000-0000-0000-000000000003',
    'u0000000-0000-0000-0000-000000000001',
    'r0000000-0000-0000-0000-000000000001',
    NULL
); -- OK

-- This will FAIL: second NULL for the same user+recipe pair
INSERT INTO Favorites VALUES (
    'a0000000-0000-0000-0000-000000000004',
    'u0000000-0000-0000-0000-000000000001',
    'r0000000-0000-0000-0000-000000000001',
    NULL
); -- ERROR: duplicate key value violates unique constraint
```

> Note: Partial indexes cannot be expressed as a named `CONSTRAINT` — they must be created as indexes. But they carry identical enforcement guarantees, and the query planner uses them for optimization too.

---

## Solution 2: `UNIQUE NULLS NOT DISTINCT` (PostgreSQL 15+)

PG 15 introduced `NULLS NOT DISTINCT`, which changes NULL semantics for a specific constraint so that `NULL` values *are* treated as equal for uniqueness purposes:

```sql
-- As a constraint (cleanest syntax)
ALTER TABLE Favorites
ADD CONSTRAINT Favorites_UniqueFavorite
    UNIQUE NULLS NOT DISTINCT (UserId, RecipeId, MenuId);

-- Equivalently, as an index
CREATE UNIQUE INDEX idx_favorites_unique_nulls_not_distinct
    ON Favorites (UserId, RecipeId, MenuId)
    NULLS NOT DISTINCT;
```

One single definition handles both the non-NULL and NULL cases. This is the preferred approach on PG 15+.

---

## Why NOT the Other Options

| Approach | Verdict |
|---|---|
| Sentinel UUID (all-zeros) | Pollutes your FK-referenced table; surprising to maintainers |
| Application-layer check | Not a DB guarantee — breaks under concurrent writes, direct `psql` access, migrations |
| Trigger | Fragile, slow, and still not a true constraint |

---

## Decision Summary

| Approach | Min PG Version | Recommended |
|---|---|---|
| Two partial unique indexes | 8.x | **Yes** — for PG < 15 |
| `UNIQUE NULLS NOT DISTINCT` | 15 | **Yes** — for PG 15+ |
| Sentinel UUID | Any | No |
| App-layer / trigger | Any | No |

**Bottom line:** For your PostgreSQL 9.0 schema, use the two-partial-index approach. Data integrity guarantees belong in the database, enforced regardless of which application, migration script, or direct session touches the data.
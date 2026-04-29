<!-- before / postgres-pro / postgres-pro-4-unique-constraint-with-nulls / run 3 -->

**Duration**: 56.5s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the expert answer from the `postgres-pro` agent:

---

## Why Standard UNIQUE Ignores NULLs

The SQL standard defines NULL as "unknown", and since `NULL = NULL` evaluates to NULL (not TRUE), a standard UNIQUE constraint never considers two NULL values to be duplicates. PostgreSQL faithfully implements this, which is why your constraint allows unlimited rows where `MenuId IS NULL`.

---

## Solution 1: Partial Unique Index (PostgreSQL 8.0+, including 9.0)

Create two separate indexes — one for the non-NULL case, one for the NULL case:

```sql
-- Enforces uniqueness across all three columns when MenuId has a value
CREATE UNIQUE INDEX idx_favorites_unique_with_menu
    ON Favorites (UserId, MenuId, RecipeId)
    WHERE MenuId IS NOT NULL;

-- Enforces uniqueness on just UserId + RecipeId when MenuId is absent
CREATE UNIQUE INDEX idx_favorites_unique_without_menu
    ON Favorites (UserId, RecipeId)
    WHERE MenuId IS NULL;
```

Drop the `ADD CONSTRAINT` approach entirely — PostgreSQL treats a unique index as equivalent to a unique constraint for enforcement purposes.

For upserts, repeat the `WHERE` predicate in `ON CONFLICT`:

```sql
INSERT INTO Favorites (FavoriteId, UserId, RecipeId, MenuId)
VALUES (gen_random_uuid(), $1, $2, NULL)
ON CONFLICT (UserId, RecipeId)
WHERE MenuId IS NULL
DO NOTHING;
```

---

## Solution 2: `UNIQUE NULLS NOT DISTINCT` (PostgreSQL 15+)

PostgreSQL 15 added a modifier that treats NULLs as equal in uniqueness checks — a single constraint handles everything:

```sql
ALTER TABLE Favorites
ADD CONSTRAINT favorites_unique_favorite
    UNIQUE NULLS NOT DISTINCT (UserId, MenuId, RecipeId);
```

Or as an index:

```sql
CREATE UNIQUE INDEX idx_favorites_unique
    ON Favorites (UserId, MenuId, RecipeId)
    NULLS NOT DISTINCT;
```

**Caveat:** `NULLS NOT DISTINCT` applies to all nullable columns in the index. If you need different NULL semantics per column, use the partial-index approach instead.

---

## Why the Three Original Approaches Fall Short

| Approach | Problem |
|---|---|
| Sentinel UUID (all-zeros) | Requires a real FK-satisfying "null menu" row per user; complicates queries; semantically wrong |
| Trigger-based check | Race conditions under concurrent writes; fragile without `SERIALIZABLE` transactions |
| Application-layer check | Not a DB guarantee — bypassed by migrations, direct access, or any bug |

---

## Recommendation

| PostgreSQL version | Recommended approach |
|---|---|
| 9.0 – 14 | Two partial unique indexes (Solution 1) |
| 15+ | `UNIQUE NULLS NOT DISTINCT` (Solution 2) |

For PostgreSQL 15+, `NULLS NOT DISTINCT` is the cleanest single-constraint solution. For any earlier version, the two-partial-index strategy is the battle-tested approach available since PostgreSQL 8.0 with no meaningful runtime cost.
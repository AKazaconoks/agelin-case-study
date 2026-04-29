<!-- after / postgres-pro / postgres-pro-4-unique-constraint-with-nulls / run 1 -->

**Duration**: 42.2s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
## Diagnosis

The root cause is standard SQL NULL semantics: `NULL <> NULL` in equality comparisons, so a B-tree unique index treats every NULL as distinct from every other NULL. PostgreSQL faithfully implements this, meaning `UNIQUE(UserId, MenuId, RecipeId)` permits unlimited rows where `MenuId IS NULL` for the same `(UserId, RecipeId)` pair.

---

## Best Modern Solution: Two Partial Indexes

Split the uniqueness guarantee into two mutually exclusive partial indexes — one covering the NULL case, one covering the non-NULL case.

```sql
-- Enforces uniqueness when MenuId IS NULL (the "no menu" favorite)
CREATE UNIQUE INDEX Favorites_UniqueFavorite_NoMenu
  ON Favorites (UserId, RecipeId)
  WHERE MenuId IS NULL;

-- Enforces uniqueness when MenuId IS NOT NULL (the "with menu" favorite)
CREATE UNIQUE INDEX Favorites_UniqueFavorite_WithMenu
  ON Favorites (UserId, MenuId, RecipeId)
  WHERE MenuId IS NOT NULL;
```

Both indexes together cover every possible row. A row must match exactly one partial index predicate, so neither index sees the other's rows and the two constraints never interfere.

---

## Why This Works Despite NULL Semantics

A partial index on `WHERE MenuId IS NULL` physically only contains rows where `MenuId IS NULL`. Within that index, `MenuId` is not a column at all — the index is on `(UserId, RecipeId)`. There are no NULLs in those two columns (both are `NOT NULL`), so standard B-tree equality works perfectly and duplicates are rejected.

The `WHERE MenuId IS NOT NULL` index works the normal way: NULLs are excluded from its scope entirely, so it also behaves like a standard unique index on `(UserId, MenuId, RecipeId)`.

This pattern holds even on PostgreSQL 9.0 — partial indexes have been available since very early Postgres versions.

---

## PostgreSQL 15+ Alternative: `NULLS NOT DISTINCT`

PostgreSQL 15 introduced the `NULLS NOT DISTINCT` modifier for unique indexes and constraints, which tells the index to treat all NULLs as equal to each other for uniqueness purposes.

```sql
-- Single constraint, PostgreSQL 15+
ALTER TABLE Favorites
ADD CONSTRAINT Favorites_UniqueFavorite
  UNIQUE NULLS NOT DISTINCT (UserId, MenuId, RecipeId);

-- Equivalent as a standalone index
CREATE UNIQUE INDEX Favorites_UniqueFavorite_idx
  ON Favorites (UserId, MenuId, RecipeId)
  NULLS NOT DISTINCT;
```

With `NULLS NOT DISTINCT`, a second row with `(same_user, NULL, same_recipe)` is rejected because NULL is now considered equal to NULL for the purpose of this index. This is the cleanest single-object solution when you're on PG 15+.

---

## Trade-offs and Caveats

**Partial indexes (PG 9.0+):**
- Works on every supported Postgres version (and is fully portable).
- Requires two index objects instead of one.
- The query planner will only use a partial index when the query's `WHERE` clause implies the index predicate. Queries that don't filter on `MenuId IS NULL / IS NOT NULL` explicitly may not benefit from either index for *lookups* — though both still enforce the constraint on *writes* regardless.
- Slightly larger total index footprint than a single index because of two index headers, but each partial index is smaller than a full index.

**`NULLS NOT DISTINCT` (PG 15+):**
- Single, clean constraint — easier to document and reason about.
- Raises a syntax error on PG 14 or earlier.
- Applies to every NULL in every column of the index, not just `MenuId` — if you later add another nullable column to the constraint, all NULLs in all indexed columns will be treated as equal.
- `NULLS NOT DISTINCT` deviates from the SQL standard (which mandates `NULL != NULL`), so portable ORM schema-diffing tools may not understand it.

**Recommendation:** Use `NULLS NOT DISTINCT` if you are on PG 15+. Use the two-partial-index pattern if you need to support older versions or want maximum portability.
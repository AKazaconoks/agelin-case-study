<!-- after / postgres-pro / postgres-pro-4-unique-constraint-with-nulls / run 3 -->

**Duration**: 42.0s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
## Diagnosis

Standard B-tree unique constraints treat every NULL as distinct from every other NULL (per the SQL standard), so `(UserId, RecipeId, NULL)` never collides with another `(UserId, RecipeId, NULL)`. You need a mechanism that enforces uniqueness **when MenuId IS NULL** while still permitting multiple distinct non-NULL MenuId values per user/recipe pair.

---

## Solution 1 — Partial Index (canonical, works back to Postgres 8.x)

Split the constraint into two partial indexes: one covering rows where `MenuId IS NOT NULL`, one covering rows where `MenuId IS NULL`.

```sql
-- Enforces uniqueness among rows that DO have a menu
CREATE UNIQUE INDEX uq_favorites_with_menu
  ON Favorites (UserId, MenuId, RecipeId)
  WHERE MenuId IS NOT NULL;

-- Enforces uniqueness among rows that have NO menu
CREATE UNIQUE INDEX uq_favorites_no_menu
  ON Favorites (UserId, RecipeId)
  WHERE MenuId IS NULL;
```

**How it works:** each partial index only covers the rows matching its `WHERE` clause, so the two populations are entirely disjoint. Within the NULL partition, `MenuId` is simply absent from the index key, meaning `(UserId, RecipeId)` must be unique there. Within the non-NULL partition, the full `(UserId, MenuId, RecipeId)` triple must be unique.

This is the right answer for Postgres 9.0 through 14. It is also the most flexible approach because the two halves of the rule can be independently dropped, modified, or have different `INCLUDE` columns.

---

## Solution 2 — `NULLS NOT DISTINCT` (Postgres 15+)

Postgres 15 introduced the `NULLS NOT DISTINCT` clause on unique indexes and constraints. It makes all NULLs compare equal for the purpose of uniqueness, matching the semantics most applications actually want.

```sql
-- As a constraint (preferred for self-documenting DDL)
ALTER TABLE Favorites
  ADD CONSTRAINT uq_favorites
  UNIQUE NULLS NOT DISTINCT (UserId, MenuId, RecipeId);

-- Equivalently as an index
CREATE UNIQUE INDEX uq_favorites
  ON Favorites (UserId, MenuId, RecipeId)
  NULLS NOT DISTINCT;
```

With this in place, two rows with `(same_user, same_recipe, NULL)` are treated as duplicates and the second insert is rejected — exactly the desired behaviour. Rows with distinct non-NULL `MenuId` values are still considered distinct.

**Caveat:** requires Postgres 15+. On older versions, use Solution 1.

---

## Solution 3 — Magic sentinel UUID (your Option 1, with notes)

Using a hard-coded UUID like `'00000000-0000-0000-0000-000000000000'` does technically work with a plain `UNIQUE` constraint, but it leaks an artificial value into the domain and complicates every query that filters for "real" menus. The partial-index approach is strictly cleaner.

---

## Trade-off Summary

| Approach | Min PG version | FK-safe | Clean domain | Complexity |
|---|---|---|---|---|
| Two partial indexes | 8.0 | Yes | Yes | Low |
| `NULLS NOT DISTINCT` | 15 | Yes | Yes | Minimal |
| Magic sentinel UUID | Any | Requires sentinel row | No | Medium |
| Trigger | Any | Yes | Yes | High, fragile |

---

## Recommendation

**On Postgres 15+:** use `NULLS NOT DISTINCT` — it's a single constraint, communicates intent directly in DDL, and requires zero extra scaffolding.

**On Postgres 9.0–14:** use the two partial indexes. The `uq_favorites_no_menu` index is the load-bearing piece; the `uq_favorites_with_menu` index replaces the plain unique constraint you would have had anyway.

Both solutions are enforced at the storage engine level — no triggers, no middleware checks, no sentinel rows. Concurrent inserts are safe because Postgres takes a row-level predicate lock on index scans during constraint checking.
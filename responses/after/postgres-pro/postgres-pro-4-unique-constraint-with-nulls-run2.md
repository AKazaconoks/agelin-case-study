<!-- after / postgres-pro / postgres-pro-4-unique-constraint-with-nulls / run 2 -->

**Duration**: 38.6s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
## Diagnosis

Standard `UNIQUE` constraints in PostgreSQL treat `NULL` as "unknown/distinct", so two rows with `NULL` in `MenuId` are never considered equal — this is SQL-standard behavior. The fix is a **partial unique index** that covers the `NULL` case separately from the non-`NULL` case.

---

## Approach 1: Two Partial Indexes (Best Solution — Postgres 8.0+)

Split the uniqueness requirement into two non-overlapping partial indexes:

```sql
-- Enforces uniqueness when MenuId IS NOT NULL
CREATE UNIQUE INDEX Favorites_UniqueFavorite_WithMenu
  ON Favorites (UserId, MenuId, RecipeId)
  WHERE MenuId IS NOT NULL;

-- Enforces uniqueness when MenuId IS NULL (the problematic case)
CREATE UNIQUE INDEX Favorites_UniqueFavorite_NoMenu
  ON Favorites (UserId, RecipeId)
  WHERE MenuId IS NULL;
```

These two indexes together cover every possible row without overlap. A row with `MenuId IS NULL` can only match another row with `MenuId IS NULL`, and the second index enforces uniqueness for exactly that set.

---

## Approach 2: `NULLS NOT DISTINCT` (Postgres 15+)

PostgreSQL 15 added `NULLS NOT DISTINCT` to `UNIQUE` constraints and indexes, which makes `NULL` values compare equal for uniqueness purposes:

```sql
ALTER TABLE Favorites
  ADD CONSTRAINT Favorites_UniqueFavorite
  UNIQUE NULLS NOT DISTINCT (UserId, MenuId, RecipeId);
```

This is the cleanest single-object solution on modern Postgres. It treats two `NULL` values in `MenuId` as equal, so `(user1, NULL, recipe1)` correctly conflicts with another `(user1, NULL, recipe1)`.

---

## Approach 3: `COALESCE` Expression Index (Postgres 8.0+)

Coerce `NULL` to a fixed sentinel UUID using an expression index, without touching actual column data or FK constraints:

```sql
CREATE UNIQUE INDEX Favorites_UniqueFavorite_Expr
  ON Favorites (UserId, COALESCE(MenuId, '00000000-0000-0000-0000-000000000000'::uuid), RecipeId);
```

The FK constraint on `MenuId` is irrelevant here — the column value remains `NULL`; only the index expression uses the sentinel. Two `NULL` `MenuId` rows both produce the sentinel value and collide on the unique index.

---

## Version Support Matrix

| Approach | Min. Postgres Version | Notes |
|---|---|---|
| Two partial indexes | 8.0 | Works on 9.0; preferred for broad compatibility |
| `NULLS NOT DISTINCT` | 15.0 | Cleanest syntax; not available on 9.0 |
| `COALESCE` expression index | 8.0 | Works on 9.0; sentinel must be outside FK domain |

---

## Recommendation

For Postgres 9.0, use **Approach 1** (two partial indexes). It is idiomatic, zero-overhead, and requires no application or schema changes beyond the two `CREATE UNIQUE INDEX` statements. If you are on Postgres 15+, migrate to `NULLS NOT DISTINCT` — it is a single constraint, semantically explicit, and easier to document and introspect.
<!-- before / postgres-pro / postgres-pro-5-jsonb-update-operations / run 1 -->

**Duration**: 70.5s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 70.45s > 60s

---
Here is the postgres-pro agent's comprehensive answer:

---

## Updating JSONB Columns in PostgreSQL

You cannot assign into a JSON sub-key directly (`SET data->'name' = ...`). You must produce a new complete JSONB value and assign it to the column. Here are all the ways to do that.

---

### 1. Full Replacement

Always works in every version — supply the entire new document:

```sql
UPDATE test
SET data = '{"name": "my-other-name", "tags": ["tag1", "tag2"]}'
WHERE id = 1;
```

**Caveat:** Any keys you omit will be lost.

---

### 2. Updating a Single Top-Level Key

**PostgreSQL 9.5+ — `jsonb_set()`**

```sql
-- jsonb_set(target jsonb, path text[], new_value jsonb, create_missing bool DEFAULT true)

UPDATE test
SET data = jsonb_set(data, '{name}', '"my-other-name"', false)
WHERE id = 1;
```

- The path is a `text[]` array: `'{name}'` targets the top-level `name` key.
- The new value must be valid JSON — a string needs inner double-quotes: `'"my-other-name"'`.
- `create_missing = true` (default) creates the key if absent; `false` silently skips it.

**PostgreSQL 9.4 — Workarounds**

*Option A — `hstore` (flat documents only):*

```sql
CREATE EXTENSION IF NOT EXISTS hstore;

UPDATE test
SET data = (data::hstore || hstore('name', 'my-other-name'))::jsonb
WHERE id = 1;
```

> `hstore` cannot represent nested objects or arrays — do not use if your document has nested structure.

*Option B — Reconstruct with `json_build_object`:*

```sql
UPDATE test
SET data = (
    SELECT json_build_object(
        'name', 'my-other-name',
        'tags', data->'tags'
    )::jsonb
)
WHERE id = 1;
```

*Option C — Custom shallow merge function:*

```sql
CREATE OR REPLACE FUNCTION jsonb_merge(base jsonb, updates jsonb)
RETURNS jsonb LANGUAGE sql IMMUTABLE AS $$
    SELECT json_object_agg(key,
        CASE WHEN updates ? key THEN updates->key ELSE base->key END
    )::jsonb
    FROM (
        SELECT key FROM jsonb_object_keys(base)    AS t(key)
        UNION
        SELECT key FROM jsonb_object_keys(updates) AS t(key)
    ) merged_keys;
$$;

UPDATE test
SET data = jsonb_merge(data, '{"name": "my-other-name"}')
WHERE id = 1;
```

---

### 3. Merging / Concatenating Objects (9.5+ only)

The `||` operator does a shallow merge, with the right side winning on conflicts:

```sql
UPDATE test
SET data = data || '{"name": "my-other-name"}'::jsonb
WHERE id = 1;

-- Update multiple keys at once:
UPDATE test
SET data = data || '{"name": "my-other-name", "status": "active"}'::jsonb
WHERE id = 1;
```

**Shallow merge caveat:** If a key holds a nested object, `||` replaces it entirely rather than recursing.

---

### 4. Updating Nested Keys (9.5+)

Pass a longer path to `jsonb_set`:

```sql
-- Nested key:
UPDATE test
SET data = jsonb_set(data, '{address, city}', '"Paris"', false)
WHERE id = 1;

-- Array element by zero-based index:
UPDATE test
SET data = jsonb_set(data, '{tags, 0}', '"new-tag"', false)
WHERE id = 1;

-- Chain calls for multiple updates in one statement:
UPDATE test
SET data = jsonb_set(
               jsonb_set(data, '{address, city}', '"Paris"', false),
               '{address, zip}', '"75001"', false
           )
WHERE id = 1;
```

---

### 5. Removing a Key (9.5+)

```sql
UPDATE test SET data = data - 'name' WHERE id = 1;

-- Remove a nested path:
UPDATE test SET data = data #- '{address, city}' WHERE id = 1;
```

---

### 6. Version Compatibility Summary

| Feature | 9.4 | 9.5+ |
|---|---|---|
| Full replacement | Yes | Yes |
| `jsonb_set()` | No | Yes |
| `\|\|` merge operator | No | Yes |
| `-` delete-key operator | No | Yes |
| `#-` delete-path operator | No | Yes |
| `jsonb_insert()` | No | Yes (9.6+) |
| `hstore` workaround | Yes (flat only) | Not needed |
| Custom merge function | Yes | Not needed |

---

### Quick Reference

```sql
-- 9.5+: update one top-level key
UPDATE test SET data = jsonb_set(data, '{name}', '"new-name"') WHERE id = 1;

-- 9.5+: merge/add multiple keys (shallow)
UPDATE test SET data = data || '{"name": "new-name", "active": true}' WHERE id = 1;

-- 9.5+: nested key
UPDATE test SET data = jsonb_set(data, '{address, city}', '"Paris"') WHERE id = 1;

-- 9.5+: remove a key
UPDATE test SET data = data - 'name' WHERE id = 1;

-- 9.4: single key, flat document, via hstore
UPDATE test SET data = (data::hstore || hstore('name', 'new-name'))::jsonb WHERE id = 1;

-- 9.4: general shallow merge via custom function
UPDATE test SET data = jsonb_merge(data, '{"name": "new-name"}') WHERE id = 1;
```

The core principle: you cannot assign directly into a JSON sub-key. You must produce a new complete JSONB value using one of the functions/operators above and assign that to the column.
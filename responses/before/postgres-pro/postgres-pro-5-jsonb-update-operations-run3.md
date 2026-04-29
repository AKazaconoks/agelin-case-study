<!-- before / postgres-pro / postgres-pro-5-jsonb-update-operations / run 3 -->

**Duration**: 77.3s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 77.29s > 60s

---
Here is the answer from the `postgres-pro` agent:

---

# Updating JSONB Columns in PostgreSQL

The short answer is that PostgreSQL does not support surgical in-place mutation of JSONB sub-keys via assignment syntax (`SET data->'name' = ...`). You always replace the column value, but the functions and operators available let you do that replacement at varying levels of granularity.

---

## 1. Full-Column Replacement (All Versions)

```sql
UPDATE test
SET data = '{"name": "my-other-name", "tags": ["tag1", "tag2"]}'
WHERE id = 1;
```

Works in every PostgreSQL version that has JSONB (9.4+). Impractical when you only want to touch one key inside a large object.

---

## 2. Key-Level Updates in PostgreSQL 9.5+

### 2a. The Concatenation / Merge Operator `||`

Merges two `jsonb` objects, with the right-hand side winning on key conflicts:

```sql
-- Update a single top-level key, leaving all others intact
UPDATE test
SET data = data || '{"name": "my-other-name"}'::jsonb
WHERE id = 1;

-- Update multiple top-level keys at once
UPDATE test
SET data = data || '{"name": "my-other-name", "active": true}'::jsonb
WHERE id = 1;
```

**Caveat:** `||` does a shallow merge — it replaces entire key values; it does not recursively merge nested objects.

### 2b. `jsonb_set()` (PostgreSQL 9.5+)

```
jsonb_set(target jsonb, path text[], new_value jsonb, create_missing bool DEFAULT true)
```

```sql
-- Update a top-level key
UPDATE test
SET data = jsonb_set(data, '{name}', '"my-other-name"')
WHERE id = 1;
```

> Note: string values must be JSON-quoted inside the jsonb literal — use `'"my-other-name"'`, not `'my-other-name'`.

---

## 3. Options for PostgreSQL 9.4 (Before `jsonb_set`)

### 3a. Cast to `text`, use `replace()`, cast back

```sql
UPDATE test
SET data = REPLACE(data::text, '"my-name"', '"my-other-name"')::jsonb
WHERE id = 1;
```

**Warning:** Plain text substitution — replaces every occurrence, not just the value of a specific key. Use only for simple, controlled cases.

### 3b. Decompose with `jsonb_each`, rebuild with `jsonb_object_agg`

The robust 9.4 approach:

```sql
UPDATE test
SET data = (
    SELECT jsonb_object_agg(
        key,
        CASE key
            WHEN 'name' THEN '"my-other-name"'::jsonb
            ELSE value
        END
    )
    FROM jsonb_each(data)
)
WHERE id = 1;
```

---

## 4. Nested Key Updates (PostgreSQL 9.5+)

Pass a multi-element path array to `jsonb_set()`:

```sql
-- Given: {"name": "x", "address": {"city": "London", "zip": "EC1"}}
UPDATE test
SET data = jsonb_set(data, '{address, city}', '"Manchester"')
WHERE id = 1;
-- Result: {"name": "x", "address": {"city": "Manchester", "zip": "EC1"}}
```

For array elements, use the zero-based integer index:

```sql
-- Replace the second element (index 1)
UPDATE test
SET data = jsonb_set(data, '{tags, 1}', '"new-tag"')
WHERE id = 1;
```

Chain calls to update several nested fields in one statement:

```sql
UPDATE test
SET data = jsonb_set(
               jsonb_set(data, '{address, city}', '"Manchester"'),
               '{address, zip}', '"M1 1AE"'
           )
WHERE id = 1;
```

---

## 5. Removing Keys

```sql
-- Remove a top-level key (9.5+)
UPDATE test SET data = data - 'tags' WHERE id = 1;

-- Remove multiple keys at once (9.5+)
UPDATE test SET data = data - ARRAY['tags', 'active'] WHERE id = 1;

-- Remove a nested key with #- (9.5+)
UPDATE test SET data = data #- '{address, zip}' WHERE id = 1;
```

In 9.4, rebuild without the key:

```sql
UPDATE test
SET data = (
    SELECT jsonb_object_agg(key, value)
    FROM jsonb_each(data)
    WHERE key <> 'tags'
)
WHERE id = 1;
```

---

## 6. Caveats and Best Practices

**Quoting string values in `jsonb_set`** — the `new_value` argument is `jsonb`, not `text`:
```sql
jsonb_set(data, '{name}', '"alice"')                     -- correct
jsonb_set(data, '{name}', to_json('alice'::text)::jsonb) -- also correct
jsonb_set(data, '{name}', 'alice')                       -- WRONG
```

**Missing intermediate paths** — use `COALESCE` as a safety net:
```sql
UPDATE test
SET data = jsonb_set(COALESCE(data, '{}'), '{address, city}', '"London"')
WHERE id = 1;
```

**Concurrency** — JSONB updates are not atomic at the key level; they read and rewrite the entire column value. Under concurrent writes to different keys of the same row, the last writer wins. Use `SELECT ... FOR UPDATE` to serialize concurrent writes to the same row.

**Performance** — Updating a JSONB column rewrites the entire value on disk (MVCC). For very large documents with frequent small updates, consider whether the frequently-updated fields belong in dedicated typed columns.

---

## Version Reference

| Feature | Min Version |
|---|---|
| `jsonb` type | 9.4 |
| `\|\|` merge operator | 9.5 |
| `jsonb_set()` | 9.5 |
| `-` / `#-` removal operators | 9.5 |
| `jsonb_set_lax()` | 14 |

If you are still on 9.4, the safest update path is the `jsonb_object_agg` reconstruction pattern shown in section 3b. Note that PostgreSQL 9.4 reached end-of-life in February 2018 — upgrading to a current release is strongly recommended.
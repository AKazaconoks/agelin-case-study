<!-- after / postgres-pro / postgres-pro-5-jsonb-update-operations / run 2 -->

**Duration**: 58.6s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the postgres-pro agent's answer:

---

## How to Update JSONB Columns in PostgreSQL

PostgreSQL does not support sub-script assignment (`SET col->'key' = val`) in `UPDATE` statements. JSONB columns must be replaced wholesale — by constructing a new JSONB value with functions/operators. The right approach depends on your Postgres version.

---

### 1. Update a single top-level key

**PostgreSQL 9.5+ (the clean path):**

```sql
-- jsonb_set(target, path, new_value [, create_missing])
UPDATE test
SET data = jsonb_set(data, '{name}', '"my-other-name"')
WHERE id = 1;

-- || merges at the top level; right-hand side wins on key conflicts:
UPDATE test
SET data = data || '{"name": "my-other-name"}'::jsonb
WHERE id = 1;
```

Both produce `{"name": "my-other-name", "tags": ["tag1", "tag2"]}`.

**Strict PostgreSQL 9.4 (no `jsonb_set`, no `||`):**

You need a helper function:

```sql
CREATE OR REPLACE FUNCTION jsonb_set_94(
    doc      jsonb,
    key      text,
    new_val  jsonb
) RETURNS jsonb LANGUAGE sql IMMUTABLE AS $$
    SELECT ('{' || string_agg(
        quote_ident(k) || ':' || v, ','
    ) || '}')::jsonb
    FROM (
        SELECT key AS k, new_val::text AS v
        UNION ALL
        SELECT kv.key, kv.value::text
        FROM jsonb_each(doc) AS kv
        WHERE kv.key <> key
    ) t;
$$;

UPDATE test
SET data = jsonb_set_94(data, 'name', '"my-other-name"')
WHERE id = 1;
```

---

### 2. Update a nested key

Assume `{"name": "x", "address": {"city": "London", "zip": "EC1"}}`:

```sql
-- 9.5+: jsonb_set takes a text[] path
UPDATE test
SET data = jsonb_set(data, '{address, city}', '"Paris"')
WHERE id = 1;

-- Chain for multiple nested updates in one statement:
UPDATE test
SET data = jsonb_set(
               jsonb_set(data, '{address, city}', '"Paris"'),
               '{address, zip}', '"75001"'
           )
WHERE id = 1;
```

The path `'{address, city}'` is shorthand for `ARRAY['address', 'city']`. Missing intermediate keys are created when `create_missing` is `true` (the default).

---

### 3. Add or remove a key

```sql
-- ADD a key (9.5+) — || creates or overwrites:
UPDATE test SET data = data || '{"active": true}'::jsonb WHERE id = 1;

-- REMOVE a top-level key (9.5+):
UPDATE test SET data = data - 'tags' WHERE id = 1;

-- REMOVE multiple keys at once:
UPDATE test SET data = data - ARRAY['tags', 'active'] WHERE id = 1;

-- REMOVE a nested key (9.5+) — #- operator takes a text[] path:
UPDATE test SET data = data #- '{address, zip}' WHERE id = 1;
```

---

### 4. Update an element inside a JSONB array

Array elements are addressed by their **0-based integer index** in the path:

```sql
-- Replace tags[0] ("tag1") with "tag0":
UPDATE test
SET data = jsonb_set(data, '{tags, 0}', '"tag0"')
WHERE id = 1;
-- Result: {"name": "my-name", "tags": ["tag0", "tag2"]}

-- Append to an array:
UPDATE test
SET data = jsonb_set(data, '{tags}', (data->'tags') || '["tag3"]'::jsonb)
WHERE id = 1;

-- Remove a specific array element by value (unnest + reaggregate):
UPDATE test
SET data = jsonb_set(
    data, '{tags}',
    COALESCE(
        (SELECT jsonb_agg(el)
         FROM jsonb_array_elements(data->'tags') AS el
         WHERE el <> '"tag1"'::jsonb),
        '[]'::jsonb
    )
)
WHERE id = 1;
```

**PostgreSQL 9.6+ bonus — `jsonb_insert`** inserts *before or after* an index without overwriting:

```sql
UPDATE test
SET data = jsonb_insert(data, '{tags, 0}', '"tag0"', false)
WHERE id = 1;
-- false = insert before; true = insert after
```

---

### 5. Version feature matrix

| Feature | 9.4 | 9.5+ | 9.6+ |
|---|---|---|---|
| `jsonb_set()` | No | Yes | Yes |
| `\|\|` merge operator | No | Yes | Yes |
| `-` delete-key operator | No | Yes | Yes |
| `#-` delete-path operator | No | Yes | Yes |
| `jsonb_build_object()` | No | Yes | Yes |
| `jsonb_insert()` | No | No | Yes |

---

### Caveats

- Every `UPDATE` rewrites the **entire** JSONB column value. On wide documents with frequent partial updates, consider normalizing hot sub-keys into real columns to reduce WAL volume and table bloat.
- PostgreSQL 9.4 reached **end-of-life in February 2020** — the practical fix for missing `jsonb_set` is to upgrade.
- GIN indexes (`CREATE INDEX ON test USING GIN (data)`) accelerate `@>` / `?` lookups but **not** `WHERE data->>'name' = 'x'`. For that, use an expression index: `CREATE INDEX ON test ((data->>'name'))`.
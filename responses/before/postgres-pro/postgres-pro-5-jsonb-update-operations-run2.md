<!-- before / postgres-pro / postgres-pro-5-jsonb-update-operations / run 2 -->

**Duration**: 62.1s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 62.06s > 60s

---
Here is the postgres-pro agent's complete answer:

---

# Updating JSONB Columns in PostgreSQL

PostgreSQL does not support partial in-place mutation of JSONB values via path assignment syntax like `data->'name' = '...'`. You must construct a new JSONB value and assign it to the column. Below are all the main approaches, ordered from simplest to most precise.

---

## 1. Replace the Entire Column Value

The most straightforward approach — just overwrite the whole document:

```sql
UPDATE test
SET data = '{"name": "my-other-name", "tags": ["tag1", "tag2"]}'
WHERE id = 1;
```

This works on all PostgreSQL versions that support JSONB (9.4+), but forces you to supply the complete document.

---

## 2. Updating a Specific Key with `jsonb_set` (PostgreSQL 9.5+)

`jsonb_set` is the surgical tool for targeted updates.

### Function Signature

```sql
jsonb_set(
    target          jsonb,       -- the original document
    path            text[],      -- key path as a text array
    new_value       jsonb,       -- replacement value (must be valid JSON)
    create_missing  boolean      -- default true: create key if absent
)
```

### Top-Level Key

```sql
UPDATE test
SET data = jsonb_set(data, '{name}', '"my-other-name"')
WHERE id = 1;
```

Note: `new_value` must be a valid JSON literal, so a string value requires the extra double-quotes inside the single-quotes (`'"my-other-name"'`).

### Nested Key

```sql
-- Given: {"name": "x", "address": {"city": "London", "zip": "E1"}}
UPDATE test
SET data = jsonb_set(data, '{address, city}', '"Paris"')
WHERE id = 1;
```

### Updating an Array Element by Index

```sql
-- Replace the first tag
UPDATE test
SET data = jsonb_set(data, '{tags, 0}', '"new-tag"')
WHERE id = 1;
```

---

## 3. Shallow Merge with the `||` Operator (PostgreSQL 9.5+)

The concatenation operator merges two JSONB objects, with right-side keys winning on collision:

```sql
UPDATE test
SET data = data || '{"name": "my-other-name", "status": "active"}'
WHERE id = 1;
```

This is a **shallow** merge — nested objects are replaced wholesale, not merged recursively:

```sql
-- BEFORE: {"config": {"theme": "dark", "lang": "en"}}
UPDATE test SET data = data || '{"config": {"theme": "light"}}' WHERE id = 1;
-- AFTER: {"config": {"theme": "light"}}   -- "lang" is lost!
```

---

## 4. Removing a Key

```sql
-- Remove a top-level key
UPDATE test SET data = data - 'name' WHERE id = 1;

-- Remove a nested key
UPDATE test SET data = data #- '{address, zip}' WHERE id = 1;
```

---

## 5. Deep / Recursive Merge for Nested Keys

```sql
CREATE OR REPLACE FUNCTION jsonb_merge_deep(base jsonb, patch jsonb)
RETURNS jsonb LANGUAGE sql IMMUTABLE AS $$
    SELECT CASE
        WHEN jsonb_typeof(base) = 'object' AND jsonb_typeof(patch) = 'object' THEN (
            SELECT jsonb_object_agg(
                COALESCE(b.key, p.key),
                CASE
                    WHEN b.value IS NULL THEN p.value
                    WHEN p.value IS NULL THEN b.value
                    ELSE jsonb_merge_deep(b.value, p.value)
                END
            )
            FROM jsonb_each(base) b
            FULL OUTER JOIN jsonb_each(patch) p USING (key)
        )
        ELSE patch
    END;
$$;
```

---

## 6. Incrementing a Numeric Field

```sql
UPDATE test
SET data = jsonb_set(
    data, '{score}',
    ((COALESCE(data->>'score', '0')::int + 1)::text)::jsonb
)
WHERE id = 1;
```

---

## Quick-Reference Summary

| Goal | Operator / Function | Min Version |
|---|---|---|
| Replace entire document | plain `SET col = '...'` | 9.4 |
| Update/create a key at any depth | `jsonb_set(col, path, value)` | 9.5 |
| Shallow merge / set multiple keys | `col \|\| '{"k":"v"}'` | 9.5 |
| Remove a top-level key | `col - 'key'` | 9.5 |
| Remove a nested key | `col #- '{a,b}'` | 9.5 |
| Deep recursive merge | custom function | 9.5 |

---

## Key Caveats

- **PostgreSQL 9.4** introduced `jsonb` but shipped none of the mutation functions. All operators and `jsonb_set` arrived in **9.5**.
- `jsonb_set`'s `new_value` is typed `jsonb`, so string literals must be double-quoted within the SQL string: `'"value"'`, not `'value'`.
- The `||` operator performs a **shallow** merge only. Use `jsonb_merge_deep` when you need recursive behavior.
- Every update rewrites the entire column value on disk — for very large documents with frequent small updates, consider a normalized relational schema.
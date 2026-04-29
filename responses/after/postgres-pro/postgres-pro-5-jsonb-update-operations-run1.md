<!-- after / postgres-pro / postgres-pro-5-jsonb-update-operations / run 1 -->

**Duration**: 45.7s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the postgres-pro agent's answer:

---

## Updating JSONB columns in PostgreSQL

PostgreSQL has no surgical in-place JSONB mutation syntax — you replace the entire column value. The key tools differ by version.

---

### PostgreSQL 9.4: Full replacement only

In 9.4, you must reconstruct the entire JSON value. The `||` merge operator was available for `jsonb` in 9.4, but `jsonb_set()` was not. The most portable approach is a full-document replacement:

```sql
-- Overwrite the whole column with a new document.
UPDATE test
SET data = '{"name": "my-other-name", "tags": ["tag1", "tag2"]}'
WHERE id = 1;
```

For programmatic partial updates in 9.4, the safest general approach is to read the row in application code, mutate the object, and write it back.

---

### PostgreSQL 9.5+: `jsonb_set()` and the `||` merge operator

9.5 introduced two first-class tools.

#### 1. Simple key replacement with `||`

The `||` operator merges two jsonb objects, with the right-hand side winning on key conflicts:

```sql
-- Update the "name" key, leaving all other keys untouched.
UPDATE test
SET data = data || '{"name": "my-other-name"}'
WHERE id = 1;
```

#### 2. `jsonb_set()` for targeted path updates

```sql
jsonb_set(target jsonb, path text[], new_value jsonb, create_missing boolean)
```

```sql
-- Update a top-level key.
UPDATE test
SET data = jsonb_set(data, '{name}', '"my-other-name"')
WHERE id = 1;

-- Update a nested key (document: {"contact": {"email": "old@x.com"}})
UPDATE test
SET data = jsonb_set(data, '{contact,email}', '"new@x.com"')
WHERE id = 1;

-- Update the second element (0-indexed) of the "tags" array.
UPDATE test
SET data = jsonb_set(data, '{tags,1}', '"tag2-updated"')
WHERE id = 1;

-- Add a new key if it does not exist (create_missing = true, the default).
UPDATE test
SET data = jsonb_set(data, '{newkey}', '"newval"', true)
WHERE id = 1;
```

The `path` argument is a `text[]`. Numeric strings in the path are treated as array indices (0-based).

#### 3. Removing a key with the `-` and `#-` operators

```sql
-- Remove the "name" key entirely.
UPDATE test
SET data = data - 'name'
WHERE id = 1;

-- Remove by path (9.5+, using the #- operator).
UPDATE test
SET data = data #- '{contact,email}'
WHERE id = 1;
```

#### 4. Chaining multiple `jsonb_set()` calls in one statement

```sql
UPDATE test
SET data = jsonb_set(
             jsonb_set(data, '{name}', '"new-name"'),
             '{tags,0}', '"tag1-updated"'
           )
WHERE id = 1;
```

---

### End-to-end example

```sql
CREATE TABLE test (id serial PRIMARY KEY, data jsonb);

INSERT INTO test (data) VALUES
  ('{"name": "my-name", "contact": {"email": "a@b.com"}, "tags": ["tag1", "tag2"]}');

-- 1. Top-level key via ||
UPDATE test SET data = data || '{"name": "my-other-name"}' WHERE id = 1;

-- 2. Nested key via jsonb_set
UPDATE test SET data = jsonb_set(data, '{contact,email}', '"c@d.com"') WHERE id = 1;

-- 3. Array element via jsonb_set
UPDATE test SET data = jsonb_set(data, '{tags,0}', '"tag1-new"') WHERE id = 1;

-- Verify
SELECT data FROM test WHERE id = 1;
-- {"name": "my-other-name", "contact": {"email": "c@d.com"}, "tags": ["tag1-new", "tag2"]}
```

---

### Version summary

| Feature | 9.4 | 9.5+ |
|---|---|---|
| `\|\|` merge operator | Yes | Yes |
| `jsonb_set()` | No | Yes |
| `-` key removal | Yes | Yes |
| `#-` path removal | No | Yes |
| Surgical path update without full rewrite | No | Yes |

---

### Important caveats

- **`||` is a shallow merge.** It replaces top-level keys wholesale — it does not deep-merge nested objects. `data || '{"contact": {"phone": "123"}}'` will silently delete `contact.email` if `contact` already existed.
- **`jsonb_set` does not recurse.** If an intermediate key in the path is missing, `create_missing = true` will create it, but only for the final path segment — intermediate missing objects need to be handled explicitly.
- **Every `UPDATE` rewrites the full row.** GIN indexes on the column must be fully maintained on each write. For high-write-volume wide documents, consider extracting hot scalar fields into dedicated columns.
- **9.4 is end-of-life.** Upgrading to PostgreSQL 14+ unlocks substantial additional JSONB tooling: `jsonb_path_query` (12+), `jsonb_set_lax` (14+), and more.
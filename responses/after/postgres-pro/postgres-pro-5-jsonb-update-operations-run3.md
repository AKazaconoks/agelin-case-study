<!-- after / postgres-pro / postgres-pro-5-jsonb-update-operations / run 3 -->

**Duration**: 57.6s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
## Updating JSONB columns in PostgreSQL

PostgreSQL does not support sub-key assignment syntax (`SET data->'name' = …`) — the `SET` clause requires a plain column reference on the left-hand side. You must replace the whole column value, or use one of the dedicated JSONB manipulation functions. Here are all the main approaches.

---

### 1. Whole-column replacement (9.4+)

The simplest approach: construct the new JSON document entirely and assign it.

```sql
UPDATE test
SET data = '{"name": "my-other-name", "tags": ["tag1", "tag2"]}'
WHERE id = 1;
```

Works everywhere but requires you to supply every key, so it is only practical when you already hold the full document on the client side.

---

### 2. `jsonb_set` — update a nested key (9.5+)

`jsonb_set(target jsonb, path text[], new_value jsonb, create_missing bool)` is the idiomatic way to surgically replace a single key, including deeply nested ones.

```sql
-- Update a top-level key
UPDATE test
SET data = jsonb_set(data, '{name}', '"my-other-name"')
WHERE id = 1;

-- Update a nested key (e.g. data->'address'->'city')
UPDATE test
SET data = jsonb_set(data, '{address, city}', '"Berlin"')
WHERE id = 1;

-- Update a specific array element by index (0-based)
UPDATE test
SET data = jsonb_set(data, '{tags, 0}', '"tag3"')
WHERE id = 1;
```

The `new_value` argument is a `jsonb` literal, so strings must be double-quoted inside the SQL string: `'"my-other-name"'`, not `'my-other-name'`.

---

### 3. `||` merge operator — shallow merge / overwrite keys (9.5+)

The `||` operator concatenates two JSONB objects, with the right-hand side winning on key conflicts. Cleanest way to add or overwrite top-level keys without touching the rest.

```sql
-- Overwrite 'name', leave 'tags' untouched
UPDATE test
SET data = data || '{"name": "my-other-name"}'
WHERE id = 1;

-- Add a new key and overwrite an existing one in one statement
UPDATE test
SET data = data || '{"name": "my-other-name", "active": true}'
WHERE id = 1;
```

Note: `||` is a **shallow** merge — if both sides share a key whose value is an object, the right-hand object **replaces** rather than deep-merges.

---

### 4. Deleting a key (9.5+)

```sql
-- Remove a top-level key
UPDATE test SET data = data - 'name' WHERE id = 1;

-- Remove multiple keys at once
UPDATE test SET data = data - '{name, tags}'::text[] WHERE id = 1;

-- Remove a nested path (9.6+, using #- operator)
UPDATE test SET data = data #- '{address, city}' WHERE id = 1;
```

---

### 5. Appending to a JSONB array (9.5+)

```sql
-- Append a new tag to the tags array
UPDATE test
SET data = jsonb_set(data, '{tags}', (data->'tags') || '["tag3"]')
WHERE id = 1;

-- Or use jsonb_insert (9.6+) for insertion at a specific position
UPDATE test
SET data = jsonb_insert(data, '{tags, 1}', '"tag_new"', true)
WHERE id = 1;
```

---

### 6. Chaining multiple updates in one statement

```sql
UPDATE test
SET data = jsonb_set(
               jsonb_set(data, '{name}', '"my-other-name"'),
               '{tags, 0}', '"tag-updated"'
           )
WHERE id = 1;
```

---

### Version availability

| Feature | Introduced |
|---|---|
| `jsonb` type | 9.4 |
| `jsonb_set` | 9.5 |
| `\|\|` merge operator | 9.5 |
| `-` key-delete operator | 9.5 |
| `jsonb_insert` | 9.6 |
| `#-` path-delete operator | 9.6 |

---

### Practical notes

- For **full-document updates** driven by the client (ORM pattern), whole-column replacement is fine.
- For **partial server-side updates** on large documents, prefer `jsonb_set` or `||` to avoid shipping the whole document over the wire.
- Every `UPDATE` in PostgreSQL writes a new row version (MVCC). Heavy JSONB updates on wide documents generate bloat faster than normalized-schema updates — tune `autovacuum` accordingly and consider a lower `FILLFACTOR` for update-heavy tables.
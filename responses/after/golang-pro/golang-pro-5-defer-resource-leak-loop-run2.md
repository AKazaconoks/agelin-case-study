<!-- after / golang-pro / golang-pro-5-defer-resource-leak-loop / run 2 -->

**Duration**: 55.3s
**Strict pass**: false
**Timed out**: false
**Failure reason**: assertion failed

---
Here is the full answer from the `golang-pro` agent:

---

## Why both shown approaches are wrong

**Approach 1 — `defer` inside the loop**

`defer` is scoped to the *function*, not the *block*. Every call to `db.Query` appends a new deferred close to the current function's defer stack. None of them fire until the enclosing function returns. While the loop is running you hold every `*sql.Rows` open simultaneously, exhausting the connection pool and leaking resources.

**Approach 2 — `defer` after the loop**

`fields` is the loop variable. After the loop exits it holds the value from the *last* iteration (or is `nil` if the loop never ran). Only that one result set gets closed, and only when the enclosing function returns. Every prior iteration leaks.

---

## The correct pattern — extract a helper function

Wrapping the per-row work in its own function means `defer fields.Close()` fires at the end of *that* function — once per iteration, at the right time.

```go
func FetchRecords(ctx context.Context, db *sql.DB) ([]Record, error) {
    outer, err := db.QueryContext(ctx, `SELECT id, name FROM items`)
    if err != nil {
        return nil, fmt.Errorf("outer query: %w", err)
    }
    defer outer.Close() // safe: single value, not inside a loop

    var records []Record
    for outer.Next() {
        rec, err := fetchTags(ctx, db, outer)
        if err != nil {
            return nil, err
        }
        records = append(records, rec)
    }
    return records, outer.Err()
}

// fetchTags is called once per outer row.
// defer inner.Close() fires when fetchTags returns — exactly once per iteration.
func fetchTags(ctx context.Context, db *sql.DB, outer *sql.Rows) (Record, error) {
    var rec Record
    if err := outer.Scan(&rec.ID, &rec.Name); err != nil {
        return rec, err
    }

    inner, err := db.QueryContext(ctx, `SELECT tag FROM tags WHERE item_id = $1`, rec.ID)
    if err != nil {
        return rec, err
    }
    defer inner.Close() // ← correct: fires at end of this function call

    for inner.Next() {
        var tag string
        if err := inner.Scan(&tag); err != nil {
            return rec, err
        }
        rec.Tags = append(rec.Tags, tag)
    }
    return rec, inner.Err()
}
```

---

## Alternative — anonymous closure (for short bodies)

If you don't want a named helper, an immediately-invoked closure gives the same scoping:

```go
for outer.Next() {
    if err := func() error {
        inner, err := db.QueryContext(ctx, `...`)
        if err != nil {
            return err
        }
        defer inner.Close() // fires when the closure returns
        // ... process inner rows ...
        return inner.Err()
    }(); err != nil {
        return nil, err
    }
}
```

---

## Key takeaways

| Approach | What happens | Verdict |
|---|---|---|
| `defer` inside loop | All closes stack up, fire at function return | **Wrong** — leaks connections |
| `defer` after loop | Only closes the last `fields` value | **Wrong** — leaks all but last |
| Explicit `Close()` at loop bottom | Fires each iteration | OK, but leaks on early `return`/`continue` |
| Helper function with `defer` | Fires at end of each helper call | **Correct and idiomatic** |
| Immediately-invoked closure with `defer` | Same as helper | **Correct** |

Always check `rows.Err()` after a `rows.Next()` loop — a partial network failure can abort iteration without returning an error from `Next()` itself.
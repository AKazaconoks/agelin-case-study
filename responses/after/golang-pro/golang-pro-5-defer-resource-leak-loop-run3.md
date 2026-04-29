<!-- after / golang-pro / golang-pro-5-defer-resource-leak-loop / run 3 -->

**Duration**: 56.2s
**Strict pass**: false
**Timed out**: false
**Failure reason**: assertion failed

---
Here's the golang-pro agent's answer:

---

## Why Both Patterns Are Wrong

**Pattern 1 — `defer` inside the loop:**

```go
for rows.Next() {
    fields, err := db.Query(...)
    defer fields.Close() // WRONG
}
```

`defer` is scoped to the **surrounding function**, not the loop iteration. Every call to `db.Query` appends a new deferred close onto the function's defer stack — none fire until the function returns. While the loop runs, every `fields` result set stays open simultaneously, holding a DB connection per iteration. On a large result set this exhausts your connection pool and causes deadlock or timeout.

**Pattern 2 — `defer` after the loop:**

```go
for rows.Next() {
    fields, err := db.Query(...)
}
defer fields.Close() // WRONG
```

`fields` is declared inside the loop body (`:=`), so it's not in scope after the loop — this doesn't even compile. Even if it were declared before the loop, only the last assigned value would be closed, leaking every prior result set.

---

## The Correct Patterns

### Option A — Extract a helper function (recommended)

`defer` works correctly here because it fires when the helper returns — once per outer loop iteration.

```go
func processRow(ctx context.Context, db *sql.DB, parentID int64) error {
    fields, err := db.QueryContext(ctx, "SELECT value FROM child WHERE parent_id = ?", parentID)
    if err != nil {
        return fmt.Errorf("querying children for parent %d: %w", parentID, err)
    }
    defer fields.Close() // correct: fires when THIS function returns

    for fields.Next() {
        var value string
        if err := fields.Scan(&value); err != nil {
            return fmt.Errorf("scanning child row: %w", err)
        }
        // process value...
    }
    return fields.Err()
}

func RunLoop(ctx context.Context, db *sql.DB) error {
    rows, err := db.QueryContext(ctx, "SELECT id FROM parent")
    if err != nil {
        return fmt.Errorf("querying parents: %w", err)
    }
    defer rows.Close()

    for rows.Next() {
        var parentID int64
        if err := rows.Scan(&parentID); err != nil {
            return fmt.Errorf("scanning parent row: %w", err)
        }
        if err := processRow(ctx, db, parentID); err != nil {
            return err
        }
    }
    return rows.Err()
}
```

### Option B — Explicit `Close()` inside the loop body

When a helper isn't practical, close explicitly at the end of each iteration:

```go
for rows.Next() {
    // ... scan parentID ...

    fields, err := db.QueryContext(ctx, "SELECT value FROM child WHERE parent_id = ?", parentID)
    if err != nil {
        return err
    }

    for fields.Next() {
        var value string
        if err := fields.Scan(&value); err != nil {
            fields.Close() // close before early return
            return err
        }
        _ = value
    }
    iterErr := fields.Err()
    fields.Close() // explicit — NOT deferred
    if iterErr != nil {
        return iterErr
    }
}
```

Option A is cleaner because the explicit `fields.Close()` in Option B must appear in **every** early-return path, which is easy to miss.

---

## Key Takeaways

- `defer` is **function-scoped, not block-scoped** — this is the root cause of both bugs. You can't fix it by moving `defer` around in the same function.
- The helper-function pattern is the idiomatic Go solution (the standard library's own `filepath.WalkDir` uses the same idea).
- Always check `rows.Err()` after the loop — a partial iteration due to a network error won't surface as an error from `rows.Scan`.
- Prefer `db.QueryContext` over `db.Query` in production code so callers can cancel in-flight queries.
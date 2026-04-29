<!-- before / golang-pro / golang-pro-5-defer-resource-leak-loop / run 3 -->

**Duration**: 57.1s
**Strict pass**: false
**Timed out**: false
**Failure reason**: assertion failed

---
Here is the expert Go answer:

---

## Why Both Options Are Wrong

### Option 1: `defer` inside the loop

```go
for rows.Next() {
    fields, err := db.Query(.....)
    defer fields.Close() // WRONG
}
```

`defer` is scoped to the **surrounding function**, not to the loop iteration. This means:

- `fields.Close()` is **not** called at the end of each loop iteration.
- Every `*sql.Rows` handle accumulates and is only closed when the enclosing function returns.
- Each open handle holds a **connection from the pool**. For N iterations, you hold N connections simultaneously — exhausting the pool and causing subsequent queries to block or time out.

### Option 2: `defer` after the loop

```go
for rows.Next() {
    fields, err := db.Query(.....)
}
defer fields.Close() // WRONG
```

- `fields` is scoped inside the loop body — **this doesn't even compile**.
- Even if declared outside the loop, `defer` would only close the **last** value assigned to `fields`; every previous iteration's `*sql.Rows` would leak.

---

## The Correct Idiomatic Pattern: Extract a Helper Function

`defer` fires when the **surrounding function** returns. So put each inner query in its own function — then `defer` fires once per call, once per iteration.

```go
package main

import (
    "context"
    "database/sql"
    "fmt"
    "log"
)

func processRow(ctx context.Context, db *sql.DB, id int) error {
    fields, err := db.QueryContext(ctx, "SELECT name, value FROM fields WHERE row_id = $1", id)
    if err != nil {
        return fmt.Errorf("querying fields for row %d: %w", id, err)
    }
    defer fields.Close() // safe: fires when this function returns, once per call

    for fields.Next() {
        var name, value string
        if err := fields.Scan(&name, &value); err != nil {
            return fmt.Errorf("scanning field for row %d: %w", id, err)
        }
        fmt.Printf("row %d: %s = %s\n", id, name, value)
    }

    // IMPORTANT: always check fields.Err() — Next() returns false on both
    // end-of-rows AND errors; you must distinguish them.
    if err := fields.Err(); err != nil {
        return fmt.Errorf("iterating fields for row %d: %w", id, err)
    }
    return nil
}

func run(ctx context.Context, db *sql.DB) error {
    rows, err := db.QueryContext(ctx, "SELECT id FROM rows_table")
    if err != nil {
        return fmt.Errorf("querying rows: %w", err)
    }
    defer rows.Close()

    for rows.Next() {
        var id int
        if err := rows.Scan(&id); err != nil {
            return fmt.Errorf("scanning row id: %w", err)
        }
        // processRow opens and closes its own *sql.Rows on each call.
        // No connection accumulation occurs.
        if err := processRow(ctx, db, id); err != nil {
            return err
        }
    }
    if err := rows.Err(); err != nil {
        return fmt.Errorf("iterating rows: %w", err)
    }
    return nil
}
```

---

## Alternative: Explicit `Close()` in the Loop Body

If extracting a helper isn't practical, call `Close()` **explicitly** at the end of each iteration, with `defer` as a safety net for early returns:

```go
for rows.Next() {
    fields, err := db.QueryContext(ctx, "SELECT name FROM fields WHERE row_id = $1", id)
    if err != nil {
        return err
    }
    defer fields.Close() // safety net for early returns

    for fields.Next() { /* ... */ }
    if err := fields.Err(); err != nil {
        return err
    }

    // Explicit close: releases the connection RIGHT NOW, not at function return.
    // Calling Close() on already-closed *sql.Rows is idempotent — safe.
    if err := fields.Close(); err != nil {
        return err
    }
}
```

---

## Summary of Best Practices

| Practice | Why It Matters |
|---|---|
| Helper function with `defer` inside | Guarantees `Close()` each iteration without leaking |
| Always call `rows.Err()` after the loop | `Next()` returns `false` on both end-of-rows and errors |
| Use `QueryContext` with a `context.Context` | Enables cancellation and deadlines |
| Set `db.SetMaxOpenConns(N)` | Makes pool exhaustion explicit rather than silently hitting the DB server limit |
| Check the error from `rows.Close()` | `Close()` can return network errors you shouldn't silently discard |

**Core rule:** the lifetime of a `*sql.Rows` must be bounded to the smallest scope possible. A helper function is the cleanest way to achieve this with `defer`.
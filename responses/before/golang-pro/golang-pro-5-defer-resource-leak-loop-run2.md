<!-- before / golang-pro / golang-pro-5-defer-resource-leak-loop / run 2 -->

**Duration**: 52.7s
**Strict pass**: false
**Timed out**: false
**Failure reason**: assertion failed

---
Here is the golang-pro agent's answer:

---

Both options in your question are problematic. Here is a full breakdown.

## Why `defer` inside a loop is wrong

`defer` is scoped to the **surrounding function**, not the loop iteration. So:

```go
for rows.Next() {
    fields, err := db.Query("SELECT ...")
    // ...
    defer fields.Close() // BAD: defers accumulate, none fire until the function returns
}
```

If the loop runs 1,000 times, you accumulate 1,000 deferred `Close()` calls, all holding open connections simultaneously — potentially exhausting your connection pool.

## Why `defer` after the loop is also wrong

```go
for rows.Next() {
    fields, err := db.Query("SELECT ...")
    // ...
}
defer fields.Close() // BAD: `fields` is scoped to the loop body — this won't even compile
```

Even if `fields` were declared outside the loop, you'd only close the *last* result set, leaking all the others.

## The correct approach: extract a helper function

The idiomatic Go solution — `defer` fires at the end of each *function call*, so wrap each iteration in its own function:

```go
func processRows(ctx context.Context, db *sql.DB, rows *sql.Rows) error {
    for rows.Next() {
        if err := processField(ctx, db, rows); err != nil {
            return fmt.Errorf("processing row: %w", err)
        }
    }
    return rows.Err()
}

func processField(ctx context.Context, db *sql.DB, rows *sql.Rows) error {
    var id int
    if err := rows.Scan(&id); err != nil {
        return fmt.Errorf("scanning: %w", err)
    }

    fields, err := db.QueryContext(ctx, "SELECT ... WHERE id = ?", id)
    if err != nil {
        return fmt.Errorf("querying fields: %w", err)
    }
    defer fields.Close() // CORRECT: fires when processField returns

    for fields.Next() {
        // process each field row
    }
    return fields.Err()
}
```

## The alternative: explicit `Close()` without defer

If extracting a function feels like too much, close explicitly — but you must call `Close()` at **every** exit point (every early `return`, `continue`, etc.), which is verbose and easy to get wrong:

```go
for rows.Next() {
    fields, err := db.QueryContext(ctx, "SELECT ...")
    if err != nil {
        return err
    }

    if err := handleFields(fields); err != nil {
        fields.Close() // must close before early return
        return err
    }

    fields.Close() // close at end of iteration
}
```

## Deeper issue: the N+1 query problem

Querying inside a loop is the classic **N+1 problem** — one query per row, multiplied by network round-trips. Strongly prefer restructuring to a **single JOIN** or a batched `IN` clause:

```go
// Single JOIN — eliminates the inner loop entirely
const query = `
    SELECT p.id, p.name, f.field_name, f.field_value
    FROM   parents p
    JOIN   fields  f ON f.parent_id = p.id
    WHERE  p.active = true
`
rows, err := db.QueryContext(ctx, query)
defer rows.Close()
// scan and aggregate into a map
```

## Summary

| Approach | Safe? | Recommended? |
|---|---|---|
| `defer` inside loop | No — leaks connections | No |
| `defer` after loop | No — won't compile / leaks | No |
| Explicit `Close()` at every exit | Safe if done carefully | Only for trivial cases |
| Extract a helper function | Safe, idiomatic | **Yes** |
| Restructure to single query/batch | Eliminates the problem entirely | **Strongly preferred** |

The Go spec is explicit: `defer` is associated with the surrounding **function**. When deferring inside a loop, always extract a function — it also makes the inner logic independently testable.
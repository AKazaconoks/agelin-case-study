<!-- before / golang-pro / golang-pro-5-defer-resource-leak-loop / run 1 -->

**Duration**: 66.5s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 66.45s > 60s

---
Here is the expert Go answer:

---

## Why Both Approaches Are Wrong

### Approach 1: `defer` Inside the Loop

```go
for rows.Next() {
    fields, err := db.Query(.....)
    defer fields.Close()  // WRONG
}
```

`defer` is scoped to the **enclosing function**, not the loop iteration. Every call to `db.Query` opens a connection from the pool, but none are released until the whole function returns. With N loop iterations you hold N connections simultaneously — this causes **connection pool exhaustion**: the loop starves waiting for a connection that can only be freed when the loop finishes, which requires a free connection. Deadlock.

### Approach 2: `defer` After the Loop

```go
for rows.Next() {
    fields, err := db.Query(.....)
    // ...
}
defer fields.Close()  // WRONG
```

Two bugs: (1) `fields` is declared inside the loop with `:=` so it doesn't exist at the defer site — won't compile, or captures only the *last* value. (2) All prior iterations' connections are never closed. `defer` still waits for function return anyway.

---

## The Idiomatic Fix: Extract a Helper Function

Move the inner query into its own function. `defer` then fires at the end of **each call** (i.e., each loop iteration), returning the connection to the pool immediately.

```go
func processRows(ctx context.Context, db *sql.DB) error {
    rows, err := db.QueryContext(ctx, "SELECT id FROM orders WHERE status = $1", "pending")
    if err != nil {
        return fmt.Errorf("querying orders: %w", err)
    }
    defer rows.Close() // safe: not in a loop

    for rows.Next() {
        var id int64
        if err := rows.Scan(&id); err != nil {
            return fmt.Errorf("scanning: %w", err)
        }
        if err := processOrderFields(ctx, db, id); err != nil {
            return fmt.Errorf("processing order %d: %w", id, err)
        }
    }
    return rows.Err() // always check iteration errors
}

// defer here is scoped to this function call — fires after each iteration
func processOrderFields(ctx context.Context, db *sql.DB, orderID int64) error {
    fields, err := db.QueryContext(ctx, "SELECT key, value FROM order_fields WHERE order_id = $1", orderID)
    if err != nil {
        return fmt.Errorf("querying fields: %w", err)
    }
    defer fields.Close() // CORRECT

    for fields.Next() {
        var key, value string
        if err := fields.Scan(&key, &value); err != nil {
            return fmt.Errorf("scanning field: %w", err)
        }
        log.Printf("order %d: %s = %s", orderID, key, value)
    }
    return fields.Err()
}
```

A **closure** works equally well if you prefer locality:

```go
runQuery := func(id int64) error {
    fields, err := db.QueryContext(ctx, "...", id)
    if err != nil { return err }
    defer fields.Close() // scoped to closure call

    for fields.Next() { /* ... */ }
    return fields.Err()
}

for rows.Next() {
    var id int64
    rows.Scan(&id)
    if err := runQuery(id); err != nil { return err }
}
```

---

## Why This Matters: Connection Pool Exhaustion

`database/sql` pools connections. An open `*sql.Rows` holds one checked-out connection. With `defer` inside a 100-iteration loop and `SetMaxOpenConns(10)`:

- Iterations 1–10 fill the pool.
- Iteration 11 blocks waiting for a free connection.
- No defer fires (function hasn't returned).
- **Deadlock** (or context timeout).

The helper-function pattern keeps utilization at just **2 connections** (outer `rows` + inner `fields`) regardless of loop length.

---

## Key Rules

| Rule | Reason |
|---|---|
| Never `defer resource.Close()` inside a loop | `defer` fires at function return, not block exit |
| Never defer a close outside the loop for something opened inside | Only closes the last value; all prior ones leak |
| Extract inner queries to a helper function or closure | Gives `defer` the correct per-iteration scope |
| Always check `rows.Err()` after the loop | Network errors surface here, not via `rows.Next()` returning false |
| Always use `QueryContext`, not `Query` | Respects context cancellation; prevents goroutine leaks |
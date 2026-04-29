<!-- after / golang-pro / golang-pro-5-defer-resource-leak-loop / run 1 -->

**Duration**: 42.9s
**Strict pass**: false
**Timed out**: false
**Failure reason**: assertion failed

---
Here's the full answer from the Go expert:

---

## Why `defer` inside a loop is a resource leak

### 1. `defer` accumulates until the surrounding function returns

`defer` is scoped to the **function**, not to the block or iteration. Every `defer fields.Close()` registers a new deferred call — none fire until the enclosing function returns. In the meantime, every result set holds an open database connection from the pool. With a large loop you exhaust `db.MaxOpenConns`, and `db.Query` blocks or returns `driver: bad connection`.

### 2. Moving `defer fields.Close()` after the loop is worse

If you hoist `fields` to the outer scope to make this compile:

```go
var fields *sql.Rows
for rows.Next() {
    fields, err = db.Query(.....)
}
defer fields.Close()
```

- `fields` holds only the **last iteration's** result set — every previous iteration leaks.
- If the loop runs zero times, `fields` is `nil` and `fields.Close()` panics.

### 3. The correct pattern: extract to a helper function (idiomatic)

Give each iteration its own function scope, and `defer` becomes correct and safe again:

```go
func queryOuter(db *sql.DB) error {
    rows, err := db.Query("SELECT id FROM parent")
    if err != nil {
        return fmt.Errorf("outer query: %w", err)
    }
    defer rows.Close()

    for rows.Next() {
        var id int
        if err := rows.Scan(&id); err != nil {
            return fmt.Errorf("scanning parent row: %w", err)
        }
        if err := processChild(db, id); err != nil {
            return err
        }
    }
    return rows.Err()
}

// defer fires at end of this call — once per iteration, not at end of queryOuter
func processChild(db *sql.DB, parentID int) error {
    fields, err := db.Query("SELECT name FROM child WHERE parent_id = ?", parentID)
    if err != nil {
        return fmt.Errorf("child query (parent %d): %w", parentID, err)
    }
    defer fields.Close() // safe here

    for fields.Next() {
        var name string
        if err := fields.Scan(&name); err != nil {
            return err
        }
        fmt.Printf("parent %d → child %s\n", parentID, name)
    }
    return fields.Err() // always check iteration error
}
```

### Summary

| Approach | Connection leak? | Correct? |
|---|---|---|
| `defer` inside loop | Yes — leaks until function returns | No |
| `defer` after loop | Yes — all but last iteration leak | No |
| Explicit `Close()` on every path | No, but fragile | Only if meticulous |
| **Helper function + `defer`** | **No** | **Yes — idiomatic** |

Use the helper-function approach. `defer` fires correctly at the end of each `processChild` call, connections are returned to the pool promptly, and early returns on error paths still trigger the close automatically.
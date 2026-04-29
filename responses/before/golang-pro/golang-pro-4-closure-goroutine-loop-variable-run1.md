<!-- before / golang-pro / golang-pro-4-closure-goroutine-loop-variable / run 1 -->

**Duration**: 48.8s
**Strict pass**: false
**Timed out**: false
**Failure reason**: assertion failed

---
Here's the golang-pro agent's answer:

---

## The Core Issue: What "Capture" Actually Means

In Go, a closure captures a **variable** (a memory location), not a **value**. This distinction is everything.

When you write:

```go
for _, s := range []string{"foo", "bar"} {
    go func() {
        fmt.Printf("s: %s\n", s)
    }()
}
```

The anonymous function captures the **address** of `s`. In Go 1.21 and earlier, there is exactly **one** `s` variable for the entire loop. Each iteration writes a new string value into that same memory location. The goroutine holds a pointer to that location and reads whatever value happens to be there **when it actually executes**.

---

## Part A: Why `s` Behaves Differently

### Synchronous (immediate) call

```go
func() { ... }()
```

The `()` calls the function **immediately and synchronously** — the loop is blocked until it returns. The sequence is deterministic:

```
s = "foo"  →  func runs, reads s ("foo")  →  s = "bar"  →  func runs, reads s ("bar")
```

The capture is the same (a pointer to `s`), but timing guarantees the closure always reads the current iteration's value.

### Goroutine call

```go
go func() { ... }()
```

`go func()` **schedules** a goroutine and returns immediately — the loop does **not** wait. The sequence becomes:

```
s = "foo"  →  goroutine-1 scheduled (captures &s)
s = "bar"  →  goroutine-2 scheduled (captures &s)
loop ends  →  both goroutines run, both read s = "bar"
```

Both goroutines hold a pointer to the **same** `s` variable. By the time the scheduler runs them, the loop has advanced `s` to `"bar"`. This is a **data race** — the loop writes `s` while goroutines read it concurrently with no synchronization. Run `go run -race` to confirm.

---

## Part B: Why `x` Works Correctly

```go
x := s   // new variable created each iteration
```

`x := s` allocates a **brand new variable** on each iteration. Each goroutine captures a **different** `x` — its own private copy that is never mutated again:

```
Iteration 1:  x₁ = "foo"  →  goroutine-1 captures &x₁  (never written again)
Iteration 2:  x₂ = "bar"  →  goroutine-2 captures &x₂  (never written again)
```

There is no shared mutable state, so no race condition.

---

## The Fix (Pre-1.22 Idiomatic Patterns)

**Shadow the loop variable:**
```go
for _, s := range []string{"foo", "bar"} {
    s := s  // new variable per iteration
    go func() {
        fmt.Printf("s: %s\n", s)
    }()
}
```

**Pass as a parameter (most explicit):**
```go
for _, s := range []string{"foo", "bar"} {
    go func(s string) {  // copied by value at call time
        fmt.Printf("s: %s\n", s)
    }(s)
}
```

---

## Go 1.22+ Changed This

Go 1.22 (February 2024) fixed this language-wide: each `for` loop iteration now creates a **new variable** for loop variables rather than reusing one across iterations. If your `go.mod` declares `go 1.22` or higher, the goroutine version works correctly without any workaround.

---

## Summary

| Scenario | `s` correct? | `x` correct? | Why |
|---|---|---|---|
| Sync call, Go ≤1.21 | Yes | Yes | Loop blocked; `s` read before mutation |
| Goroutine, Go ≤1.21 | **No** (race) | Yes | One shared `s`; per-iteration `x` |
| Goroutine, Go ≥1.22 | Yes | Yes | `s` is now per-iteration by spec |

**The key mental model:** a closure captures a *binding* (variable address), not a value at capture time. Goroutines make this dangerous because they decouple the moment of capture from the moment of execution, allowing the captured variable to be mutated in between.
<!-- after / golang-pro / golang-pro-4-closure-goroutine-loop-variable / run 1 -->

**Duration**: 44.4s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here's the golang-pro agent's answer:

---

## Why `s` and `x` behave differently

### 1. Closures capture variables by reference, not by value

A Go closure does not snapshot the value of a variable at the moment it's created. It captures a *reference to the variable itself* — a pointer to the storage location. If the variable's value changes after the closure is created but before the closure reads it, the closure sees the new value.

### 2. The loop variable `s` is a single variable, reused each iteration (Go 1.21 and earlier)

In Go 1.21 and earlier, `for _, s := range ...` declares `s` exactly once. Each iteration assigns a new value into that *same memory location*. All closures that capture `s` share the same address.

**Immediately-invoked closures (first loop)** run synchronously before the loop advances, so `s` still holds the current iteration's value when the closure body executes — timing works in your favour here.

**Goroutine closures (second loop)** are merely *scheduled*, not run immediately. The loop continues, overwrites `s` with `"bar"`, and only *then* does the scheduler run the goroutines. Both goroutines see `s == "bar"`. This is also a data race, detectable with `go test -race`.

### 3. Why `x := s` works in both cases

```go
x := s  // new variable declared inside the loop body
```

This allocates a *brand-new variable on each iteration*. Each goroutine captures a *different* `x` — one per iteration — so no later iteration can overwrite it. That's why `x` always prints correctly.

The canonical pre-1.22 fix is to shadow the loop variable:

```go
for _, s := range []string{"foo", "bar"} {
    s := s  // new variable, shadows the loop var
    go func() {
        fmt.Printf("s: %s\n", s)
    }()
}
```

### 4. Timing is the exposing mechanism, not the root cause

Both loops have the same root cause — closures capture `s` by reference. The difference is only *when* the closure body executes:

| Version | When body runs | `s` at that moment |
|---|---|---|
| Immediately invoked | Before next iteration | Current value |
| Goroutine | After loop completes (likely) | Final value (`"bar"`) |

The first loop "working" is an accident of synchronous execution, not a guarantee.

### 5. Go 1.22 changed this

Go 1.22 introduced **per-iteration loop variables**: each iteration gets its own distinct `s`. Under 1.22+, the goroutine version works correctly without any `x := s` workaround.

The behaviour is controlled by the `go` directive in `go.mod`, not just the compiler version:

```
go 1.21   // single shared variable — goroutine version has the race
go 1.22   // per-iteration variable — goroutine version is safe
```

**Bottom line**: Pre-1.22, `s` is a single shared variable; goroutines that run after the loop see only the final value. `x := s` allocates a fresh copy each iteration, giving each goroutine its own private variable. The fix is either `x := s` (works everywhere) or bumping `go.mod` to `go 1.22`.
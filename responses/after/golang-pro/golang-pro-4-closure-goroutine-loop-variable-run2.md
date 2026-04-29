<!-- after / golang-pro / golang-pro-4-closure-goroutine-loop-variable / run 2 -->

**Duration**: 46.1s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
## The Root Cause: Closures Capture Variables, Not Values

A Go closure captures a **reference to a variable**, not a snapshot of its value at the moment of creation. That single fact explains the entire output difference.

---

## Part A: Why `s` behaves differently in the two versions

### IIFE (immediately-invoked) version

```go
func() { fmt.Printf("s: %s\n", s) }()  // called RIGHT NOW, before next iteration
```

The closure is invoked **synchronously** before the loop advances `s`. When it runs in iteration 1, `s` is still `"foo"`. Correct output.

### Goroutine version

```go
go func() { fmt.Printf("s: %s\n", s) }()  // scheduled for later; loop continues immediately
```

`go func()` schedules execution and returns instantly. The loop keeps running. By the time the goroutine actually executes, **both iterations have already completed** and `s` holds its final value `"bar"`. Both goroutines share a reference to the **same** loop variable — so both print `"bar"`.

The precise timeline:

```
Iteration 1:  s = "foo"   goroutine-1 spawned (captures &s)
Iteration 2:  s = "bar"   goroutine-2 spawned (captures &s)
Loop ends.    s == "bar" now

goroutine-1 runs: reads *&s == "bar"  →  s: bar
goroutine-2 runs: reads *&s == "bar"  →  s: bar
```

---

## Part B: Why `x` is always correct

```go
x := s  // new variable, new memory address, every iteration
```

`x := s` creates a **brand-new variable** each iteration and immediately copies the current `s` into it. Each goroutine's closure captures a reference to its **own** `x` — no other code ever writes to that `x` again, so it always reads the value it was given at declaration.

```
Iteration 1:  x1 = "foo"   goroutine-1 captures &x1
Iteration 2:  x2 = "bar"   goroutine-2 captures &x2

goroutine-1 runs: reads *&x1 == "foo"  →  x: foo  ✓
goroutine-2 runs: reads *&x2 == "bar"  →  x: bar  ✓
```

This `x := s` pattern is the classic idiomatic fix for loop-variable capture bugs in Go.

---

## Go 1.22+ Note

Go 1.22 changed `for` loop semantics so that **each iteration gets its own distinct copy of the loop variable**. Under `go 1.22` (in `go.mod`), even the goroutine version would work correctly without the `x := s` workaround, because `s` itself would be per-iteration. The fix is only active when the module's `go` directive is `1.22` or higher.
<!-- before / golang-pro / golang-pro-4-closure-goroutine-loop-variable / run 2 -->

**Duration**: 49.1s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the answer from the `golang-pro` agent:

---

## How Go Closures Capture Variables

Go closures capture variables **by reference**, not by value. A closure does not snapshot the value of a variable at the moment of creation — it holds a pointer to the variable itself. Whatever value that variable holds when the closure *executes* is what the closure sees.

---

## Part 1: The Immediately-Invoked Case (Correct Output)

```go
for _, s := range []string{"foo", "bar"} {
    x := s
    func() {
        fmt.Printf("s: %s\n", s)
        fmt.Printf("x: %s\n", x)
    }()  // called immediately, right here
}
```

The anonymous function is invoked with `()` on the same line it is defined — execution is **synchronous**. The closure runs to completion before the loop advances. Therefore:

- Iteration 1: `s == "foo"`, closure runs, prints `"foo"`, loop advances.
- Iteration 2: `s == "bar"`, closure runs, prints `"bar"`, loop ends.

Even though `s` is captured by reference, it doesn't matter here because the closure always executes while `s` still holds the current iteration's value.

---

## Part 2: The Goroutine Case (Surprising Output for `s`)

```go
for _, s := range []string{"foo", "bar"} {
    x := s
    go func() {
        fmt.Printf("s: %s\n", s)
        fmt.Printf("x: %s\n", x)
    }()
}
time.Sleep(time.Second)
```

`go func()` **schedules** the closure to run on a new goroutine — the loop does not wait. The loop variable `s` is a **single variable reused across all iterations** (pre-Go 1.22). Both closures capture a reference to that same `s`.

Timeline:

```
Iteration 1: s = "foo", goroutine G1 scheduled (not yet running)
Iteration 2: s = "bar", goroutine G2 scheduled (not yet running)
Loop ends:   s = "bar"  ← final value
G1 runs:     reads s → "bar"  (wrong!)
G2 runs:     reads s → "bar"  (correct by coincidence)
```

By the time the goroutines actually execute, the loop has finished and `s` holds its last value, `"bar"`. This is a **data race** on the loop variable (detectable with `go run -race`).

---

## Part 3: Why `x := s` Fixes It

```go
x := s
```

This creates a **brand-new variable `x`** on each iteration with its own distinct memory address. Since each iteration produces a different `x`, each goroutine captures a reference to a different variable that is never mutated again.

```
Iteration 1: s = "foo", x1 = "foo", G1 captures &x1
Iteration 2: s = "bar", x2 = "bar", G2 captures &x2
Loop ends:   x1 == "foo" (unchanged), x2 == "bar" (unchanged)
G1 runs:     reads x1 → "foo"  ✓
G2 runs:     reads x2 → "bar"  ✓
```

An equivalent, more explicit fix is to pass `s` as a function argument, which copies by value:

```go
for _, s := range []string{"foo", "bar"} {
    go func(s string) {
        fmt.Printf("s: %s\n", s)
    }(s)  // s is copied into the parameter here
}
```

---

## Part 4: Go 1.22+ Fixes This at the Language Level

Before Go 1.22, the `for` loop created **one variable per loop** (one `s` shared across all iterations). Starting with **Go 1.22**, each iteration creates a **new variable**, so closures in goroutines capture distinct values automatically — no `x := s` workaround needed.

This behavior is controlled by the `go` directive in your `go.mod`, not just the compiler version:

```
go 1.22
```

With `go 1.21` or lower in `go.mod`, you get the old behavior even with a newer toolchain.

---

## Summary

| Scenario | `s` correct? | `x` correct? | Why |
|---|---|---|---|
| Immediately-invoked func (pre-1.22) | Yes | Yes | Runs synchronously while `s` holds current value |
| Goroutine (pre-1.22) | No (race) | Yes | Loop reuses `s`; goroutines run after loop ends; `x` is a fresh copy |
| Goroutine (Go 1.22+) | Yes | Yes | Each iteration creates a new `s` variable |

**Bottom line:** Prior to Go 1.22, always copy loop variables before launching goroutines — either via `x := s` or by passing as a function argument. In Go 1.22+, the language spec fixes this automatically.
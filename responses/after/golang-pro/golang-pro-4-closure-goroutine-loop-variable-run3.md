<!-- after / golang-pro / golang-pro-4-closure-goroutine-loop-variable / run 3 -->

**Duration**: 53.1s
**Strict pass**: false
**Timed out**: false
**Failure reason**: assertion failed

---
Here is the golang-pro agent's answer:

---

## The core issue: closures capture variables, not values

A Go closure does not snapshot the value of a variable at the moment the closure is created. It captures a *reference* to the variable itself — meaning the closure holds a pointer to the memory location where that variable lives. Whenever the closure reads the variable, it reads whatever value is stored at that location *at the time of the read*, not at the time the closure was defined.

In the loop:

```go
for _, s := range []string{"foo", "bar"} {
```

In Go 1.21 and earlier, `s` is a *single variable* declared once before the loop begins and then *reassigned* on each iteration. The loop body, and any closures created inside it, all share the same `s` variable.

---

## Part (a): Why does `s` print `bar` twice in the goroutine version?

**Synchronous case (first loop):**

The closure is invoked immediately with `()`. The loop body does not advance until the closure returns. So execution is strictly sequential:

1. `s` is assigned `"foo"` → closure executes → reads `s` → sees `"foo"`
2. `s` is assigned `"bar"` → closure executes → reads `s` → sees `"bar"`

The read and the current value of `s` are always in sync.

**Goroutine case (second loop):**

The `go` keyword schedules the closure to run *concurrently* — it does not block. What actually happens:

1. `s` is assigned `"foo"` → Goroutine A is *scheduled* (but may not run yet)
2. `s` is assigned `"bar"` → Goroutine B is scheduled
3. `time.Sleep` gives the scheduler a chance to run both goroutines
4. Goroutine A finally runs, reads `s` — sees **`"bar"`** (the loop already finished)
5. Goroutine B runs, reads `s` — sees **`"bar"`**

Both goroutines share the *same* `s` variable. By the time either executes, the loop has already advanced `s` to its final value. This is the classic goroutine-closure capture race. The race detector (`go test -race`) would flag this read/write pair.

---

## Part (b): Why does `x` always work correctly?

```go
x := s
go func() { fmt.Printf("x: %s\n", x) ... }()
```

`x := s` creates a *brand new variable* on each iteration, initialized to the current value of `s`. Each iteration's closure captures a *different* `x`:

- Iteration 1: new variable `x₁` allocated, set to `"foo"` → Goroutine A captures `x₁`
- Iteration 2: new variable `x₂` allocated, set to `"bar"` → Goroutine B captures `x₂`

When goroutine A runs and reads `x`, it reads `x₁`, which no one else ever writes to — its value remains `"foo"` forever. Each goroutine owns its own variable that is never mutated after the closure is created.

| | `s` (Go ≤1.21) | `x := s` |
|---|---|---|
| How many variables? | One, shared across all iterations | One new variable per iteration |
| Who can write it? | The loop itself (each iteration) | No one after the assignment |
| What the closure sees | Whatever the loop last wrote | Only what was written at creation |

---

## Go 1.22+ changed this behavior

Starting in **Go 1.22**, the language spec changed `for` loop variable scoping: each iteration now gets its *own* copy of the loop variable rather than reusing a single one. Under Go 1.22+, `s` inside the goroutine closure behaves exactly like `x` did in the old workaround — the bug no longer exists.

This change is version-gated: it only activates for modules declaring `go 1.22` or later in their `go.mod`, preserving backward compatibility for older modules.

---

**Key takeaways:**
- Closures capture *variables* (memory locations), not *values*. Reads happen at execution time, not at closure creation time.
- Goroutines execute *lazily* — a goroutine scheduled inside a loop will very likely run *after* the loop has already advanced the variable.
- `x := s` works because it allocates a fresh, per-iteration variable the goroutine exclusively owns.
- In Go 1.22+, the loop variable itself gets per-iteration allocation, making `x := s` unnecessary — but worth understanding.
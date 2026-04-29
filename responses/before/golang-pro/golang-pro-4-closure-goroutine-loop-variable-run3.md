<!-- before / golang-pro / golang-pro-4-closure-goroutine-loop-variable / run 3 -->

**Duration**: 70.9s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 70.92s > 60s

---
Here is the golang-pro agent's answer:

---

## Go Closures and Goroutines: Why Loop Variables Behave Differently

This is one of the most common sources of confusion in Go, and it stems from a single core concept: **closures capture variables by reference, not by value**.

---

### 1. Closures Capture Variables, Not Values

When a closure references a variable from its enclosing scope, it holds a **pointer to the variable itself** — not a snapshot of its value. Whatever value lives at that address when the closure *executes* is what it sees.

```go
x := "hello"
f := func() { fmt.Println(x) } // captures the variable x, not "hello"
x = "world"
f() // prints "world", not "hello"
```

In a `for _, s := range ...` loop (pre-Go 1.22), there is **one single variable `s`** for the entire loop. Each iteration assigns a new value to that same memory location.

---

### 2. Part (a): Why the Immediate Call Sees the Correct Value

The closure is called synchronously with `func() { ... }()`. Execution is sequential — the closure runs **to completion before `s` is updated for the next iteration**.

```
Iteration 1: s = "foo"  ->  closure runs  ->  prints "foo"  ->  loop advances
Iteration 2: s = "bar"  ->  closure runs  ->  prints "bar"  ->  loop ends
```

No concurrency, so the closure always sees the expected value of `s`.

---

### 3. Part (a) Continued: Why Goroutines See the Wrong Value

`go func() { ... }()` **schedules** the closure but returns immediately. The loop advances — potentially updating `s` — before any goroutine has run.

```
Iteration 1: s = "foo"  ->  G1 scheduled (not yet run)  ->  loop advances
Iteration 2: s = "bar"  ->  G2 scheduled (not yet run)  ->  loop ends
  ...
G1 wakes up: reads s  ->  s == "bar"  ->  prints "bar"  ← WRONG
G2 wakes up: reads s  ->  s == "bar"  ->  prints "bar"
```

Both goroutines share a reference to the **same `s` variable**. By the time either runs, the loop has moved `s` to `"bar"`. Running with `go run -race` would flag this as a data race.

---

### 4. Part (b): Why `x := s` Fixes the Problem

```go
for _, s := range []string{"foo", "bar"} {
    x := s  // <-- key line
    go func() {
        fmt.Printf("x: %s\n", x) // always correct
    }()
}
```

`x := s` does two things:
1. Creates a **brand-new variable** `x` with its own distinct memory address.
2. Copies the **current value of `s`** into it at that moment.

Because `x` is declared inside the loop body, Go allocates a **fresh `x` per iteration**. Each goroutine captures a different memory location that never changes.

```
Iteration 1: x₁ := "foo"  ->  G1 captures &x₁
Iteration 2: x₂ := "bar"  ->  G2 captures &x₂
  ...
G1: reads x₁  ->  "foo"  ✓
G2: reads x₂  ->  "bar"  ✓
```

---

### 5. The Idiomatic Alternative: Pass as a Function Argument

```go
for _, s := range []string{"foo", "bar"} {
    go func(s string) {   // new parameter, local to this invocation
        fmt.Printf("s: %s\n", s)
    }(s)   // current value evaluated and copied here
}
```

The outer `s` is evaluated at the `go` statement (when the value is correct) and passed by value. Many developers prefer this style because the data flow is explicit in the signature.

| Technique | Verdict |
|---|---|
| Capture `s` directly in goroutine | Bug — shared reference, racy |
| `x := s` inside loop | Good — new variable per iteration |
| Pass as argument `go func(s string)(s)` | Best — intent is explicit |

---

### 6. Go 1.22: This Bug Is Now Fixed By Default

Starting with **Go 1.22**, the compiler creates a **new loop variable per iteration** automatically — the same effect as `x := s` but without the boilerplate.

```go
// go.mod: go 1.22
for _, s := range []string{"foo", "bar"} {
    go func() {
        fmt.Printf("s: %s\n", s) // correct without x := s!
    }()
}
```

This change was made specifically to eliminate this class of bug. For codebases targeting Go 1.21 or earlier, the `x := s` / argument-passing patterns remain necessary.

---

### Summary

| Question | Answer |
|---|---|
| Why does the immediate closure see the right `s`? | It runs synchronously before the loop advances — no race possible |
| Why do goroutines see the wrong `s`? | They all share one reference to `s`; the loop updates it before they run |
| Why does `x := s` fix it? | Allocates a distinct variable per iteration; each goroutine gets its own copy |

**The golden rule:** if a goroutine (or any deferred/async closure) captures a loop variable, copy the value into a new per-iteration variable before launching the goroutine.
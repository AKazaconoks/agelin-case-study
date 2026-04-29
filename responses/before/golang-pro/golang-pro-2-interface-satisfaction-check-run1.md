<!-- before / golang-pro / golang-pro-2-interface-satisfaction-check / run 1 -->

**Duration**: 67.0s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 67.01s > 60s

---
Here's a thorough answer from the Go expert agent:

---

## Go Interface Compliance: Runtime vs Compile-Time Checks

### 1. Why `val.(Somether)` fails on a concrete type

Type assertions operate on **interface values**, not concrete types. The syntax `x.(T)` means "extract the dynamic type stored inside this interface value." If `x` is already a concrete type, the compiler knows its exact type — there's no interface box to unwrap.

```go
val := MyType("hello")
_, ok := val.(Somether) // compile error: non-interface type MyType on left
```

The left-hand side of a type assertion **must be an interface type**.

---

### 2. The `var _ Iface = (*MyType)(nil)` idiom explained

This line has three parts:

**`var _ T = expr`** — The blank identifier `_` discards the variable but forces the compiler to type-check the assignment. Zero runtime overhead, no "declared and not used" error.

**`(*MyType)(nil)`** — A typed nil pointer. This is a *type conversion*, not a dereference. It creates a `*MyType` value with a nil pointer — no allocation, no real object needed. The only purpose is to give the compiler a value of type `*MyType` to check against the interface.

**Why it causes a compile error in the example** — `MyType` only has `Method2() bool`, but `Somether` requires `Method() bool`. Neither `MyType` nor `*MyType` satisfies `Somether`, so the assignment fails with a clear error message. That's the *point* — you want the compiler to tell you immediately.

---

### 3. Runtime check via type assertion

To use a type assertion at runtime, you need an interface value on the left-hand side. Assign to `any` first:

```go
func checkAtRuntime(v any) {
    if s, ok := v.(Somether); ok {
        fmt.Printf("%T implements Somether, Method() returned %v\n", v, s.Method())
    } else {
        fmt.Printf("%T does NOT implement Somether\n", v)
    }
}
```

Always use the two-value form `s, ok := v.(T)` — it never panics. The one-value form `s := v.(T)` panics on failure.

---

### 4. Compile-time check — the correct idiomatic way

Make the type satisfy the interface, then the blank-identifier assignment compiles cleanly:

```go
type Somether interface {
    Method() bool
}

type MyType string

func (mt MyType) Method() bool { return true }

// Compile-time checks — zero runtime cost:
var _ Somether = MyType("")
var _ Somether = (*MyType)(nil)  // alternative using typed nil
```

Place these at package level, near the type definition.

---

### 5. Pointer receivers vs value receivers

This is the most common source of confusion:

| Method defined on | In method set of |
|---|---|
| `T` (value receiver) | both `T` and `*T` |
| `*T` (pointer receiver) | only `*T` |

```go
type Counter struct{ n int }

func (c Counter) String() string { return fmt.Sprintf("%d", c.n) }  // value receiver
func (c *Counter) Reset()        { c.n = 0 }                        // pointer receiver

var _ Stringer = Counter{}       // OK: value receiver satisfies Stringer
var _ Both     = (*Counter)(nil) // OK: *Counter has both methods
// var _ Both  = Counter{}       // FAILS: Counter missing Reset()
```

**Practical rule:** if your type has any pointer-receiver methods, use `(*MyType)(nil)` in compile-time checks and store `*MyType` in interface variables.

---

### Summary

| Technique | Syntax |
|---|---|
| Runtime check (safe, no panic) | `s, ok := v.(Somether)` (where `v` is an interface) |
| Compile-time, value receiver | `var _ Somether = MyType{}` |
| Compile-time, pointer receiver | `var _ Somether = (*MyType)(nil)` |

The `var _ Iface = (*Type)(nil)` idiom is the canonical Go answer to enforcing interface contracts at compile time. It costs nothing at runtime and gives you an immediate, descriptive error the moment a method signature drifts out of sync.
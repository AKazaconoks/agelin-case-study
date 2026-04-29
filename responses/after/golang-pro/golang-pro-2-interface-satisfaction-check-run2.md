<!-- after / golang-pro / golang-pro-2-interface-satisfaction-check / run 2 -->

**Duration**: 54.6s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the answer from the `golang-pro` agent:

---

## Go Interface Compliance Checks: Compile-Time vs Runtime

There are two distinct mechanisms here, and they serve different purposes.

---

### 1. Why `val.(Somether)` fails on a concrete type

Type assertions only work on **interface values**. The expression `val.(T)` says "I know this interface value holds a concrete type T underneath — unwrap it." If `val` is already a concrete type (like `MyType`), the compiler rejects this: there is nothing to unwrap.

The fix: assign your value to an `interface{}` (or `any`) first, then assert against that.

```go
var iface interface{} = val
result, ok := iface.(Somether)
```

---

### 2. The two-value runtime assertion

```go
var iface interface{} = val
_, ok := iface.(Somether)
if ok {
    fmt.Println("val implements Somether")
}
```

The two-value form `x, ok := iface.(T)` **never panics**. If the underlying type does not satisfy the interface, `ok` is `false` and `x` is the zero value for `T`. The single-value form `x := iface.(T)` panics on failure — prefer the two-value form unless you are certain.

Use runtime checking when you receive values through interface parameters and need to branch on capability.

---

### 3. The compile-time blank-identifier trick — dissected

```go
var _ Somether = (*MyType)(nil)
```

Break this into its parts:

- **`(*MyType)(nil)`** — a type conversion that creates a typed nil pointer of type `*MyType`. The value is nil (zero allocation, no heap activity), but the type is known to the compiler. Think of it as "a `*MyType` that points to nothing, used purely to carry the type."
- **`var _ Somether = ...`** — the blank identifier `_` discards the variable so it never appears in your binary. The compiler still performs the assignment-compatibility check: it verifies that the right-hand side satisfies `Somether`. If it does not, you get a compile error.
- **Net effect**: zero runtime cost, zero binary size impact, and an immediate compile error the moment your type stops satisfying the interface.

**Why `*MyType` and not `MyType`?** `*MyType`'s method set is a superset of `MyType`'s (it includes both value-receiver and pointer-receiver methods). Using the pointer form is the more conservative and common choice.

In your example, `MyType` doesn't satisfy `Somether` at all (it has `Method2`, not `Method`) — so the compiler error is the check working correctly.

---

### Complete runnable example

```go
package main

import "fmt"

type Somether interface {
    Method() bool
}

type MyType string
func (mt MyType) Method2() bool { return true }

type MyTypeFixed string
func (mt MyTypeFixed) Method() bool { return true }

type MyTypePtr string
func (mt *MyTypePtr) Method() bool { return true }

// Compile-time checks — zero binary output
// var _ Somether = (*MyType)(nil)   // ERROR: MyType does not implement Somether
var _ Somether = (*MyTypeFixed)(nil) // OK
var _ Somether = (*MyTypePtr)(nil)   // OK
// var _ Somether = MyTypePtr("")    // ERROR: value type missing pointer-receiver method

func main() {
    var val interface{} = MyTypeFixed("hello")
    if s, ok := val.(Somether); ok {
        fmt.Println("implements Somether, Method() =", s.Method())
    }

    concrete := MyTypeFixed("world")
    var boxed interface{} = concrete
    _, ok := boxed.(Somether)
    fmt.Println("concrete boxed check:", ok) // true

    ptrVal := MyTypePtr("ptr")
    var boxed2 interface{} = &ptrVal // must pass pointer
    _, ok2 := boxed2.(Somether)
    fmt.Println("pointer-receiver check:", ok2) // true

    var boxed3 interface{} = ptrVal  // value, not pointer
    _, ok3 := boxed3.(Somether)
    fmt.Println("pointer-receiver as value:", ok3) // false
}
```

Output:
```
implements Somether, Method() = true
concrete boxed check: true
pointer-receiver check: true
pointer-receiver as value: false
```

---

### 4. When to use each approach

| Situation | Use |
|---|---|
| You own the type and want a build-breaking safety net | Compile-time: `var _ Iface = (*T)(nil)` |
| You receive `interface{}`/`any` at runtime and want to branch on capability | Runtime two-value assertion: `x, ok := v.(Iface)` |
| You need to call the interface methods after checking | Runtime assertion (you get the typed value back as `x`) |
| You want to document and enforce interface contracts on your types | Compile-time, placed near the type definition |

The compile-time trick is commonly placed just below a type declaration, making it self-documenting: any reader immediately sees which interfaces the type is intended to satisfy.
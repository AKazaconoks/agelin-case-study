<!-- before / golang-pro / golang-pro-2-interface-satisfaction-check / run 3 -->

**Duration**: 89.2s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 89.16s > 60s

---
Here is the golang-pro agent's full answer:

---

## Why `val.(Somether)` Fails on Concrete Types

Type assertions in Go are only valid on **interface values**. The expression `val.(T)` says "I have an interface value; tell me if the underlying concrete type is T." When `val` is already a concrete type (like `MyType`), the compiler knows the exact type at compile time — there is nothing to assert. The operation is meaningless, so the compiler rejects it.

```go
package main

import "fmt"

type Somether interface {
    Method() bool
}

type MyType string
func (mt MyType) Method2() bool { return true } // wrong name — not Method()

type GoodType string
func (g GoodType) Method() bool { return true }

func main() {
    // WRONG — val is a concrete type; type assertions require an interface.
    // val := MyType("hello")
    // _, ok := val.(Somether) // compile error

    // CORRECT — assign to an interface variable first, then assert.
    var iface interface{} = GoodType("hello")
    if _, ok := iface.(Somether); ok {
        fmt.Println("GoodType satisfies Somether") // printed
    }

    var iface2 interface{} = MyType("hello")
    if _, ok := iface2.(Somether); ok {
        fmt.Println("MyType satisfies Somether")
    } else {
        fmt.Println("MyType does NOT satisfy Somether") // printed
    }
}
```

---

## Anatomy of `var _ Iface = (*MyType)(nil)` — The Compile-Time Check

Break this line into its parts:

| Piece | Meaning |
|---|---|
| `var _` | Declare a blank identifier variable. It is discarded — nothing is stored or allocated at runtime. |
| `= (*MyType)(nil)` | Create a **nil pointer** of type `*MyType`. A nil pointer is typed and valid as an assignment right-hand side. |
| `Iface` (the declared type) | Force the compiler to verify that `*MyType` is assignable to `Iface`, i.e., it implements every method. |

Because there is no runtime behaviour, the compiler evaluates this entirely at **compile time**. Zero runtime cost.

**Why a pointer?** `*MyType` is preferred because it avoids constructing a real zero value and lets you test the pointer-receiver method set explicitly.

**Why the original example throws a compile error:** `MyType` has `Method2() bool` but `Somether` requires `Method() bool` — different names. Neither `MyType` nor `*MyType` satisfies `Somether`, so the compiler immediately rejects the assignment.

---

## Runtime Boolean Check (idiomatic)

```go
func checkAtRuntime(v any) {
    if s, ok := v.(Stringer); ok {
        fmt.Printf("implements Stringer: %q\n", s.String())
    } else {
        fmt.Printf("%T does NOT implement Stringer\n", v)
    }
}
```

Always use the **two-value form** `_, ok := v.(Iface)`. The single-value form `s := v.(Iface)` **panics** if the assertion fails.

---

## Compile-Time Check (idiomatic, corrected)

```go
package main

import "fmt"

type Doer interface{ Do() string }
type ReadWriter interface {
    Read() []byte
    Write([]byte)
}

type SimpleWorker struct{ label string }
func (w SimpleWorker) Do() string { return "doing: " + w.label }

type Buffer struct{ data []byte }
func (b *Buffer) Read() []byte   { return b.data }
func (b *Buffer) Write(p []byte) { b.data = append(b.data, p...) }

// Compile-time assertions — zero runtime cost, pure type-checker directives.
var (
    _ Doer       = SimpleWorker{}
    _ Doer       = (*SimpleWorker)(nil)
    _ ReadWriter  = (*Buffer)(nil) // Buffer uses pointer receivers; must use *Buffer
)

func main() {
    w := SimpleWorker{label: "task-1"}
    fmt.Println(w.Do())

    buf := &Buffer{}
    buf.Write([]byte("hello"))
    fmt.Printf("read back: %s\n", buf.Read())
}
```

If you add `var _ Doer = (*Buffer)(nil)` (Buffer has no `Do()`), the build immediately fails:
```
*Buffer does not implement Doer (missing method Do)
```

---

## When to Use Each Approach

| Situation | Approach |
|---|---|
| Guarantee your type satisfies an interface at build time | `var _ Iface = (*T)(nil)` |
| Check at runtime whether a received value has a capability | `_, ok := v.(Iface)` |
| Publishing a package / documenting type contracts | compile-time |
| Middleware, plugins, or any-typed parameters | runtime |
| Both guarantee + conditional use | compile-time assertion + runtime check at call site |

The compile-time assertions are commonly placed in a `compliance_test.go` file so they carry no production binary weight:

```go
// compliance_test.go
var (
    _ io.Reader    = (*MyReader)(nil)
    _ fmt.Stringer = MyValue{}
)
```
<!-- before / golang-pro / golang-pro-3-append-evaluated-not-used / run 2 -->

**Duration**: 50.5s
**Strict pass**: false
**Timed out**: false
**Failure reason**: assertion failed

---
Here is the full answer from the Go expert:

---

## Understanding Go's `append` Function

### 1. Why the Compiler Error Occurs

The error `append(sliceA, 4) evaluated but not used` means you called a function that returns a value, but discarded it. Go's compiler enforces this strictly to prevent silent bugs.

The surface-level fix is:
```go
sliceA = append(sliceA, 4)
```

But understanding *why* `append` returns a value is the real lesson.

---

### 2. How `append` Works — Return Value Semantics

In Go, a slice is not a dynamic array object. It's a lightweight **value type** (a struct with three fields):

```
+----------+---------+----------+
| Pointer  |  Length |  Capacity|
| (to arr) |  (len)  |  (cap)   |
+----------+---------+----------+
```

When you pass a slice to a function, Go passes a **copy of that descriptor**. Since `append` cannot modify your original variable (no reference semantics on the header), it must **return a new descriptor** with the updated state. If you ignore the return value, `sliceA` is completely unchanged.

---

### 3. Corrected Code

```go
package main

import "fmt"

func main() {
    var array [10]int
    sliceA := array[0:5]

    fmt.Println("Before:", sliceA, "len:", len(sliceA), "cap:", cap(sliceA))

    sliceA = append(sliceA, 4) // always assign the result back
    fmt.Println("After: ", sliceA, "len:", len(sliceA), "cap:", cap(sliceA))
}
```

Output:
```
Before: [0 0 0 0 0] len:5 cap:10
After:  [0 0 0 0 0 4] len:6 cap:10
```

---

### 4. The Critical Nuance — Shared vs. New Backing Array

There are two distinct behaviors depending on remaining capacity:

#### Case A: Capacity available → backing array is **shared**

```go
array := [10]int{1, 2, 3, 4, 5, 6, 7, 8, 9, 10}
sliceA := array[0:3]         // len=3, cap=10
sliceB := append(sliceA, 99) // writes into array[3]

fmt.Println(array)  // [1 2 3 99 5 6 7 8 9 10] ← array mutated!
fmt.Println(sliceA) // [1 2 3]                  ← len unchanged
fmt.Println(sliceB) // [1 2 3 99]
```

`array[3]` was silently overwritten. Any other slice sharing that backing array will see the change.

#### Case B: No capacity left → **new allocation**, fully independent

```go
sliceA := []int{1, 2, 3} // len=3, cap=3 — no room
sliceB := append(sliceA, 99)
sliceA[0] = 777

fmt.Println(sliceA) // [777 2 3]
fmt.Println(sliceB) // [1 2 3 99] — completely independent
```

| Condition | New allocation? | Arrays shared? |
|---|---|---|
| `len < cap` | No | Yes — be careful |
| `len == cap` | Yes | No — safe |

---

### 5. Practical Rule

> **Always assign `append`'s return value.** If you need a guaranteed independent copy, use:

```go
independent := append([]int(nil), sliceA...)
```

A `nil` slice always has zero capacity, so this forces a fresh allocation with no shared state.
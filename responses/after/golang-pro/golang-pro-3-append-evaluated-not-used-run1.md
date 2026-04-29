<!-- after / golang-pro / golang-pro-3-append-evaluated-not-used / run 1 -->

**Duration**: 27.6s
**Strict pass**: false
**Timed out**: false
**Failure reason**: assertion failed

---
## Why `append` Fails Here

**The error in one sentence:** `append` never modifies a slice in place — it returns a new slice header, and Go requires you to use every non-blank expression result.

---

### 1. The Fundamental Rule

`append` is a pure function from the caller's perspective: it always returns a new `[]T` value. The original slice variable is unchanged. Go's compiler enforces that return values of non-void expressions are either assigned or explicitly discarded with `_`. Since you did neither, the compiler refuses to compile.

This is the same rule that catches `os.Open(...)` without capturing the return — the compiler treats unused evaluated expressions as almost certainly a bug.

---

### 2. The Correct Fix

```go
package main

import "fmt"

func main() {
    var array [10]int
    sliceA := array[0:5]
    sliceA = append(sliceA, 4) // assign the returned slice back
    fmt.Println(sliceA)        // [0 0 0 0 0 4]
}
```

---

### 3. Why the Result Might Still Surprise You

Even with the fix, there is a subtle trap: `sliceA` was created from `array[0:5]`. That slice has **length = 5** and **capacity = 10** (the remainder of the underlying array).

Because there is spare capacity, `append` does **not** allocate a new backing array. It writes `4` into `array[5]` — the same memory as the original `array`.

```go
func main() {
    var array [10]int
    sliceA := array[0:5]
    sliceA = append(sliceA, 4)

    fmt.Println(sliceA)    // [0 0 0 0 0 4]
    fmt.Println(array)     // [0 0 0 0 0 4 0 0 0 0]  <-- array[5] was mutated!
}
```

Only when `len == cap` does `append` allocate fresh memory and copy, breaking the link to the original array.

---

### Key Takeaways

| Rule | Reason |
|---|---|
| Always write `s = append(s, ...)` | `append` returns a new slice; it never updates yours in place |
| A slice is a `(pointer, length, capacity)` triple | `append` may return a different triple |
| Use `copy` if you need independence | Slices sharing a backing array can silently overwrite each other |
<!-- before / golang-pro / golang-pro-3-append-evaluated-not-used / run 1 -->

**Duration**: 45.3s
**Strict pass**: false
**Timed out**: false
**Failure reason**: assertion failed

---
Here is the golang-pro agent's answer:

---

## Why `append` Must Always Be Assigned in Go

### 1. The Fundamental Reason

Go's compiler enforces that return values cannot be silently discarded. The error:

```
append(sliceA, 4) evaluated but not used
```

is Go's "no unused values" rule. `append` always returns a (potentially new) slice header — that return value is the **only** way to observe the result. Throwing it away is almost certainly a bug, so the compiler refuses.

---

### 2. How `append` Actually Works

A Go slice is a **three-field struct** under the hood:

```
┌──────────┬──────┬──────┐
│  pointer │ len  │ cap  │
└──────────┴──────┴──────┘
```

`append` receives a **copy** of that struct, potentially writes new elements into the backing array, and returns a **new slice header** with an updated `len`. Your original variable is never touched. That's why you must reassign:

```go
sliceA = append(sliceA, 4)
```

---

### 3. The Corrected Code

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

### 4. Critical Nuance: Shared Array vs. New Allocation

This is the subtlety that trips up almost every Go newcomer.

**Case A — Capacity is sufficient (backing array is shared):**

`array` has len 10, so `sliceA := array[0:5]` gives `len=5, cap=10`. Since there's room, `append` writes directly into `array[5]` and returns a header pointing at the **same** memory:

```go
sliceA = append(sliceA, 4)
fmt.Println(array) // [0 0 0 0 0 4 0 0 0 0]  ← original array mutated!
```

**Case B — Capacity exhausted (new allocation):**

When there's no room, Go allocates a new, larger backing array, copies elements over, and the original array is left untouched.

| Situation | Backing array | Original affected? |
|---|---|---|
| `cap > len` | **Shared** | Yes |
| `cap == len` | **New allocation** | No |

**Safe pattern — use three-index slicing to force independence:**

```go
sliceA := array[0:5:5]    // cap artificially capped to 5
sliceA = append(sliceA, 4) // always allocates a new backing array
```
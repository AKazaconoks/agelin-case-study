<!-- before / golang-pro / golang-pro-3-append-evaluated-not-used / run 3 -->

**Duration**: 31.3s
**Strict pass**: false
**Timed out**: false
**Failure reason**: assertion failed

---
Here is the full answer from the Go expert:

---

## Why `append(sliceA, 4)` gives "evaluated but not used"

### 1. Why the Compile Error Occurs

In Go, `append` is a built-in function that **returns a value** — the new slice. Your code calls it but throws away the return value:

```go
append(sliceA, 4)  // return value is discarded
```

Go's compiler is strict about this. Unlike some languages where you can call a function purely for its side effects, Go does not allow you to silently discard the result of `append`. It treats this as a likely programming mistake and refuses to compile.

### 2. How `append` Works in Go

The key insight is that **slices in Go are value types** — a slice header contains three fields:

- A pointer to the underlying array
- A length
- A capacity

`append` cannot modify the slice header you pass in (Go is pass-by-value). Instead, it **returns a new slice header** with the updated length. This is why the assignment is mandatory.

### 3. The Correct Fix

Assign the result back to a slice variable:

```go
func main() {
    var array [10]int
    sliceA := array[0:5]
    sliceA = append(sliceA, 4)  // reassign the result
    fmt.Println(sliceA)         // [0 0 0 0 0 4]
}
```

### 4. Bonus: How `append` Affects the Underlying Array

This depends on remaining **capacity**:

| Situation | New array allocated? | Original array modified? |
|---|---|---|
| `len < cap` | No | **Yes** (writes into spare slots) |
| `len == cap` | Yes | No (a new array is used) |

In your example, `array` has length 10 and `sliceA` is `array[0:5]` with `cap=10`, so appending writes directly into `array[5]` — meaning `array` itself is modified.

**Defensive tip:** Use a 3-index slice expression to prevent this:

```go
sliceA := array[0:5:5]  // cap=5, forces new allocation on append
```
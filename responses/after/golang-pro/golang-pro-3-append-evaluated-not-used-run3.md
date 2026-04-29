<!-- after / golang-pro / golang-pro-3-append-evaluated-not-used / run 3 -->

**Duration**: 31.3s
**Strict pass**: false
**Timed out**: false
**Failure reason**: assertion failed

---
Here's the answer from the Go expert:

---

## Why `append` Fails Here

**The compile error occurs because `append` returns a value and Go forbids discarding it as a standalone statement.** Unlike languages where collection methods mutate in place, Go's `append` is a pure function — it returns a new (or extended) slice, and you must capture it.

---

### 1. Why the Compile Error Occurs

Writing:
```go
append(sliceA, 4)
```
is like writing `2 + 2` as a standalone statement — the result goes nowhere, so the compiler rejects it. This prevents a very common class of bugs.

---

### 2. The Correct Fix

Assign the return value back to the slice variable:

```go
func main() {
    var array [10]int
    sliceA := array[0:5]
    sliceA = append(sliceA, 4) // capture the returned slice
    fmt.Println(sliceA)        // [0 0 0 0 0 4]
}
```

---

### 3. How `append` Actually Works

A Go slice is a three-field struct: `[ pointer | length | capacity ]`

`append` **never modifies your original slice variable** (Go is pass-by-value). It always returns a new slice header. Two cases:

- **Capacity is sufficient** (`len < cap`): writes the element at index `len`, returns a new header with `len+1`.
- **Capacity is exhausted** (`len == cap`): allocates a new backing array, copies existing elements, appends, returns the new header.

---

### 4. The Underlying Array Sharing Gotcha

In your code, `sliceA := array[0:5]` has `len=5, cap=10`. Appending one element **won't allocate** — it writes directly into `array[5]`, silently mutating the original array:

```go
sliceA = append(sliceA, 99)
fmt.Println(array[5]) // 99 — the original array was mutated!
```

To prevent this, use a **three-index slice** to cap the capacity at the length:
```go
sliceA := array[0:5:5] // forces reallocation on first append
```
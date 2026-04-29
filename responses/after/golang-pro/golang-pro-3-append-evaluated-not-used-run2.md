<!-- after / golang-pro / golang-pro-3-append-evaluated-not-used / run 2 -->

**Duration**: 25.6s
**Strict pass**: false
**Timed out**: false
**Failure reason**: assertion failed

---
Here's the answer from the Go expert:

---

**Root cause:** `append` never modifies its input slice — it returns a new slice header. Discarding the return value is a compile error in Go.

A slice is a three-field struct: `{pointer, length, capacity}`. When you call `append(sliceA, 4)`, Go produces a *new* slice header (possibly pointing at a new backing array), leaving `sliceA` completely unchanged. Because the compiler can prove the return value is the only path to the modified data, it treats throwing it away as a hard error — not a warning.

**Fix:**

```go
func main() {
    var array [10]int
    sliceA := array[0:5]
    sliceA = append(sliceA, 4) // assign the returned slice back
    fmt.Println(sliceA)        // [0 0 0 0 0 4]
}
```

**Three things to internalize:**

1. **Slice headers are value types.** Passing `sliceA` to `append` hands over a *copy* of that struct. Growth is recorded in the returned copy, not the original.

2. **Capacity determines reallocation.** Here `array` has 10 elements and `sliceA` covers indices 0–4, so there's room at index 5 — no new allocation occurs. Had `sliceA` been at capacity, `append` would allocate a brand-new backing array, making the return value the *only* reference to the result.

3. **The compiler enforces this.** Unlike many languages where ignoring a return value is silently allowed, Go makes discarding `append`'s result a compile-time error, saving you from a silent bug.

The idiomatic Go pattern is always `s = append(s, elem)` — always reassign.
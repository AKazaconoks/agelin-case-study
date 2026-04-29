<!-- before / c-expert / c-expert-5-malloc-vs-calloc / run 2 -->

**Duration**: 48.0s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here's the expert C answer:

---

## `malloc` vs `calloc`: Key Differences

### Functional Differences

`malloc(n * sizeof(char*))` — allocates **uninitialized** memory in a single byte-count argument. The contents are undefined (garbage values).

`calloc(n, sizeof(char*))` — allocates **zero-initialized** memory using two arguments (count, element size). Every byte is guaranteed to be `0`.

---

### Overflow Safety — The Most Important Difference

```c
// DANGEROUS: silent integer overflow if count is large
ptr = malloc(count * sizeof(char *));

// SAFER: calloc detects overflow internally and returns NULL
ptr = calloc(count, sizeof(char *));
```

On a 32-bit system, if `count` is `SIZE_MAX/4 + 1`, the multiplication overflows silently in the `malloc` version, allocating far less memory than intended — a serious security vulnerability. `calloc` handles the overflow check for you.

---

### Performance

- `malloc` is typically faster since it skips initialization.
- `calloc` on modern OSes can be nearly as fast for large allocations, because the kernel may hand out pre-zeroed pages via virtual memory (copy-on-write zero pages) — making the zeroing essentially free.
- If you'd need `malloc` + `memset` anyway, `calloc` is usually preferable — it's a single call and may be OS-optimized.

---

### Pointer Array Gotcha

```c
// calloc: all pointers are NULL — safe to check immediately
char **arr = calloc(MAXELEMS, sizeof(char *));
if (arr[i] != NULL) { ... }  // Correct

// malloc: pointers contain garbage — must initialize before checking
char **arr = malloc(MAXELEMS * sizeof(char *));
if (arr[i] != NULL) { ... }  // UNDEFINED BEHAVIOR
```

For pointer arrays, `calloc` is the natural choice — `NULL` is the meaningful "unset" sentinel.

> **Note:** The C standard doesn't guarantee that all-zero-bits equals a null pointer, but this holds true on every mainstream platform (x86, ARM, etc.).

---

### When to Use Each

| Situation | Prefer |
|---|---|
| Pointer arrays (NULL as sentinel) | `calloc` |
| Overflow-safe allocation | `calloc` |
| Security-sensitive code (no info leak) | `calloc` |
| Zero-initialized structs/arrays | `calloc` |
| Immediate overwrite after allocation | `malloc` |
| Custom initialization (e.g., `memset` to `0xFF`) | `malloc` |
| Performance-critical, known-safe sizes | `malloc` |

---

### Recommended Pattern

```c
char **create_string_array(size_t count) {
    char **array = calloc(count, sizeof(char *));  // safe, zero-init
    if (!array) return NULL;
    return array;  // all pointers are NULL, ready for use
}
```

**Bottom line:** Default to `calloc` when you want zero-initialized memory or need overflow safety. Use `malloc` when you will immediately overwrite the memory and care about avoiding even a trivial initialization cost.
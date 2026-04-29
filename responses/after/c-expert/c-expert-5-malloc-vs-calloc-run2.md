<!-- after / c-expert / c-expert-5-malloc-vs-calloc / run 2 -->

**Duration**: 40.3s
**Strict pass**: false
**Timed out**: false
**Failure reason**: assertion failed

---
Here is the c-expert's answer:

---

## Functional Differences

The key difference is **initialization**:

```c
ptr = malloc(MAXELEMS * sizeof(char *));
// Memory contains garbage — uninitialized bytes
```

```c
ptr = calloc(MAXELEMS, sizeof(char*));
// Memory is zero-initialized — all bytes set to 0
```

After `malloc`, dereferencing `ptr[i]` without explicit initialization is undefined behavior. After `calloc`, each `ptr[i]` is guaranteed to be a null pointer.

---

## Overflow-Safe Multiplication

`calloc` performs **overflow checking** on the multiplication:

```c
// Vulnerable to integer overflow if MAXELEMS is large
ptr = malloc(MAXELEMS * sizeof(char *));

// calloc detects overflow and returns NULL
ptr = calloc(MAXELEMS, sizeof(char*));
```

If `MAXELEMS * sizeof(char*)` wraps around, `malloc` receives a small value and "succeeds" with insufficient memory — a classic heap overflow vector. `calloc` detects overflow and safely returns `NULL`.

---

## Performance Considerations

- **`malloc` + `memset`**: two operations, explicit zeroing in userspace.
- **`calloc`**: single call; modern allocators often satisfy it with zero-filled pages from the kernel (`mmap`), skipping explicit zeroing entirely.

For large allocations, `calloc` can be measurably faster. For small allocations, the difference is negligible.

---

## When to Use Each

**Prefer `calloc` when:**
- You need zero-initialized memory (pointer arrays, counters, flags).
- Working with large allocations where size-multiplication overflow is possible.
- Zero is a meaningful default for your data.

**Prefer `malloc` when:**
- You'll immediately overwrite every byte with real data (no point zeroing first).
- Performance is critical and zero-init is provably unnecessary.

---

## Correctness Gotchas

**Zero-initialized pointers are null pointers** (guaranteed by the C standard), so `calloc` is safe for pointer arrays. But **zero-initialized `double` is `+0.0`**, which may be valid data — don't treat it as a sentinel.

```c
// Safe: NULL sentinel works
char **strings = calloc(10, sizeof(char *));
for (int i = 0; strings[i] != NULL; i++) { /* ... */ }

// Risky: 0.0 might be a real measurement, not "unset"
double *values = calloc(10, sizeof(double));
```

---

## C Standard Basis

- **C11 §7.22.3.2** (`calloc`): allocates space for `nmemb` objects of size `size`, all bits initialized to zero.
- **C11 §7.22.3.4** (`malloc`): allocates space with *indeterminate* initial value — reading it before writing is UB.

---

## Quick Example

```c
// calloc: safe to iterate until NULL without filling every slot
char **argv = calloc(argc + 1, sizeof(char *));

// malloc: every slot must be explicitly initialized before use
char **argv2 = malloc((argc + 1) * sizeof(char *));
for (int i = 0; i <= argc; i++) argv2[i] = NULL;  // mandatory
```

**Bottom line:** reach for `calloc` when zero-initialization is semantically correct for your data; it's safer against overflow bugs and potentially faster for large buffers. Use `malloc` when you know you'll immediately populate every byte and want to avoid the (often free) zeroing cost.
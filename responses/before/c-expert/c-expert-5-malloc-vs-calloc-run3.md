<!-- before / c-expert / c-expert-5-malloc-vs-calloc / run 3 -->

**Duration**: 51.0s
**Strict pass**: false
**Timed out**: false
**Failure reason**: assertion failed

---
Here's the full answer from the C expert:

---

# `malloc` vs `calloc`: A Comprehensive Comparison

## 1. Functional Differences

**malloc signature:**
```c
void *malloc(size_t size);
```

**calloc signature:**
```c
void *calloc(size_t nmemb, size_t size);
```

- **Arguments**: `malloc` takes a single size, `calloc` takes element count + element size
- **Initialization**: `malloc` returns **uninitialized** memory; `calloc` returns **zero-initialized** memory
- **Overflow safety**: `calloc` returns `NULL` if `nmemb * size` would overflow; `malloc` doesn't check

---

## 2. Zero-Initialization

`calloc` guarantees all bytes are zero. `malloc` returns whatever was in memory before:

```c
char **ptrs1 = malloc(10 * sizeof(char*));
// ptrs1[0..9] contain garbage — DANGEROUS to dereference

char **ptrs2 = calloc(10, sizeof(char*));
// ptrs2[0..9] are guaranteed NULL
```

---

## 3. Overflow Safety

```c
size_t huge = SIZE_MAX / 2;

// Multiplication may silently wrap around → tiny buffer → buffer overflow
ptr = malloc(huge * sizeof(char*));

// calloc detects overflow and returns NULL
ptr = calloc(huge, sizeof(char*));
```

This matters especially when sizes come from user input.

---

## 4. Performance

- `calloc` can be **faster** than `malloc + memset` because modern OSes keep pre-zeroed pages — `calloc` can map them directly instead of writing zeros.
- `malloc` has no initialization overhead, so it wins when you'll overwrite the memory immediately.
- Never do `malloc` + `memset(ptr, 0, size)` when `calloc` does the same thing in one call.

---

## 5. When to Use Each

| Use `calloc` when... | Use `malloc` when... |
|---|---|
| You need NULL pointer arrays | You'll immediately fill the buffer |
| Zero is a meaningful initial value | Performance is critical, no init needed |
| Size calculation might overflow | Working with buffers filled by I/O |
| Security matters (no residual data) | |

---

## 6. A Subtle Portability Caveat

The C standard only guarantees zero *bytes* — it does **not** guarantee that zero bytes equal `NULL` or `0.0` on all architectures. On virtually all modern systems (x86, ARM) this holds, but it's worth knowing for truly portable code:

```c
// Technically not portable (works everywhere in practice):
double *nums = calloc(10, sizeof(double)); // nums[0] == 0.0? Usually yes.
void **ptrs = calloc(10, sizeof(void*));   // ptrs[0] == NULL? Usually yes.
```

---

**Bottom line**: Prefer `calloc` for safety (overflow protection + zero init). Use `malloc` when you control the size calculation and will overwrite the memory immediately.
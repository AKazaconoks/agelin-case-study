<!-- after / c-expert / c-expert-5-malloc-vs-calloc / run 3 -->

**Duration**: 45.0s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the c-expert's answer:

---

## `malloc` vs `calloc` — Key Differences

The differences fall into three areas: **initialization**, **overflow protection**, and **performance**.

---

### 1. Initialization

- `malloc(MAXELEMS * sizeof(char *))` — returns **uninitialized** memory containing arbitrary garbage values.
- `calloc(MAXELEMS, sizeof(char *))` — returns **zero-initialized** memory (all bytes set to `0`).

---

### 2. Overflow-Safe Multiplication

`calloc` takes two separate arguments (`count`, `size`) and **internally checks for overflow** in the multiplication. `malloc` does not — you're on your own:

```c
#include <stdint.h>
#include <stdlib.h>

size_t huge = SIZE_MAX / 2;

// Multiplication silently overflows — you get a tiny allocation
char **p1 = malloc(huge * sizeof(char *));

// calloc detects overflow, returns NULL safely
char **p2 = calloc(huge, sizeof(char *));
// p2 == NULL — overflow was caught
```

This makes `calloc` especially valuable when **sizes come from untrusted input**.

---

### 3. Performance

Counterintuitively, `calloc` is often *faster* than `malloc + memset` for large allocations. The OS hands out **zero pages via copy-on-write**; no physical memory is touched until you write to it. For `malloc`, if you then call `memset`, you force every page into RAM immediately.

---

### Zero Initialization Is Semantically Meaningful for Pointer Arrays

For a `char **` array, zero means all pointers start as `NULL` — which is a valid, checkable state:

```c
char **arr = calloc(10, sizeof(char *));
// All arr[i] == NULL — safe to iterate and conditionally free
for (int i = 0; i < 10; i++) {
    free(arr[i]);  // free(NULL) is a no-op, so this is safe
}
free(arr);
```

With `malloc` you'd need an explicit `memset(arr, 0, 10 * sizeof(char *))`.

---

### Practical Rules of Thumb

| Use `calloc` when... | Use `malloc` when... |
|---|---|
| You need zero-initialized memory | You'll immediately overwrite the contents |
| Sizes come from user input (overflow safety) | You control the size and it can't overflow |
| Allocating large blocks (OS zero-page optimization) | You need maximum speed for many small allocations |
| Zero is a meaningful default (pointers, flags) | You have a custom initialization pattern |

**Avoid the false-safety trap:** don't reach for `calloc` just to suppress garbage-memory bugs. Relying on coincidental zeros instead of proper initialization will mask bugs that tools like Valgrind or AddressSanitizer would catch. Use `calloc` when zero is a *semantically correct* starting state, not as a crutch.

---

### Edge Cases

- `calloc(0, size)` / `calloc(n, 0)` — returns `NULL` or a unique non-`NULL` pointer (implementation-defined); always check.
- Both return `NULL` on allocation failure — always check.
- Zero-initialized bits are not guaranteed to be `0.0` for floats on exotic (non-IEEE 754) architectures, though this is irrelevant on any modern hardware.
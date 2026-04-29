<!-- after / c-expert / c-expert-1-cast-malloc / run 1 -->

**Duration**: 42.9s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
## Should you cast the result of `malloc` in C?

**Short answer: No.** The cast is unnecessary, potentially harmful, and considered poor style in C.

---

### Why NOT to cast

**1. Masks a missing `#include <stdlib.h>`**

The most dangerous reason. Without the header, the compiler (pre-C99) assumes `malloc` returns `int`. Without a cast, you get a warning. *With* the cast, it silently compiles — but on 64-bit systems where `int` is 4 bytes and pointers are 8, the address gets truncated and you get undefined behavior at runtime.

```c
/* Missing #include <stdlib.h> */
int *ptr = (int*)malloc(100);  /* Compiles silently, corrupts address on 64-bit */
int *ptr = malloc(100);        /* At least warns you */
```

**2. `void *` already converts implicitly in C**

`malloc` returns `void *`, which implicitly and safely converts to any pointer type in C. The cast is simply redundant.

**3. Violates DRY — duplicates type information**

If you change the pointer type, you must update two places instead of one:

```c
/* Only one place to change if you switch to long* */
long *sieve = malloc(sizeof(*sieve) * length);

/* Must update BOTH the declaration and the cast */
long *sieve = (long *)malloc(sizeof(*sieve) * length);
```

Using `sizeof(*sieve)` compounds this benefit — the allocation size also tracks the type automatically.

---

### Historical context

In **K&R C** (pre-1989), there was no `void *` — `malloc` returned `char *`, so casts were genuinely required. **ANSI C89** introduced `void *` and made the cast obsolete. Many old tutorials never caught up, which is why the habit persists.

---

### When casting IS appropriate

| Situation | Reason |
|---|---|
| **C++ code** | C++ forbids implicit `void *` conversion; use `static_cast<int*>(...)` |
| **C compiled as C++** | Same reason |
| **Some MISRA-C or legacy static analyzers** | Tool-specific requirements |

---

### Best practice

```c
#include <stdlib.h>

int *sieve = malloc(sizeof(*sieve) * length);
if (!sieve) {
    /* always check for allocation failure */
}
```

No cast. `sizeof` on the dereferenced pointer. Header included. Return value checked.
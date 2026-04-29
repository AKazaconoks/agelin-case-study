<!-- after / c-expert / c-expert-1-cast-malloc / run 2 -->

**Duration**: 36.8s
**Strict pass**: false
**Timed out**: false
**Failure reason**: assertion failed

---
## Why NOT to Cast `malloc` in C

The cast `(int *)` on `malloc` is considered bad practice in C for several important reasons:

---

### 1. Masks a Missing `#include <stdlib.h>`

This is the most dangerous issue. Without the proper header, pre-C99 compilers assume any undeclared function returns `int`. On a 64-bit system, `malloc` actually returns a 64-bit pointer — without the declaration, the compiler truncates it to 32 bits, and then the explicit cast silently "fixes" the type. Your program will crash or corrupt memory.

```c
/* BAD - no #include <stdlib.h> */
int *ptr = (int *) malloc(100);  /* Cast hides the missing declaration */

/* GOOD - compiler catches the missing header */
int *ptr = malloc(100);  /* Error: implicit declaration of 'malloc' */
```

The cast actively suppresses the diagnostic that would alert you to the problem.

---

### 2. Violates DRY — Redundant Type Repetition

The cast forces you to write the type in two places, creating a maintenance hazard:

```c
/* BAD - type appears twice */
struct complex_type *p = (struct complex_type *) malloc(sizeof(struct complex_type));

/* GOOD - type appears once, via the pointer itself */
struct complex_type *p = malloc(sizeof(*p));
```

If you later change the pointer type, you must update both the cast and the `sizeof`. Miss one and you have a silent bug.

---

### 3. `void *` Implicitly Converts in C

In C (unlike C++), `void *` automatically and safely converts to any pointer type without a cast. The assignment is already well-defined:

```c
int *ptr = malloc(sizeof(int) * n);  /* void* → int* is implicit and correct */
```

The cast adds visual noise with zero benefit.

---

### 4. C vs. C++

The cast **is** required in C++, because C++ does not allow implicit `void *` conversions. But this is one of the reasons you shouldn't compile C code as C++ — they are different languages. If you're writing C, write C.

```cpp
// C++ only — cast required or use new
int *ptr = static_cast<int *>(malloc(sizeof(int) * n));
```

---

### Bottom Line

```c
/* Correct, idiomatic C */
#include <stdlib.h>

int *sieve = malloc(sizeof(*sieve) * length);
if (!sieve) { /* handle allocation failure */ }
```

**Never cast `malloc` in C.** It provides zero benefit and introduces multiple classes of subtle bugs — the most serious being silently truncated pointers on 64-bit platforms when `<stdlib.h>` is missing.
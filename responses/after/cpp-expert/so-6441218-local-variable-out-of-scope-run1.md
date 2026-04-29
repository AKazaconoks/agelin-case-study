<!-- after / cpp-expert / so-6441218-local-variable-out-of-scope / run 1 -->

**Duration**: 47.3s
**Strict pass**: false
**Timed out**: false
**Failure reason**: assertion failed

---
Here is the cpp-expert's full answer:

---

## What's Happening: Undefined Behavior That "Works"

This code demonstrates **undefined behavior** (UB) — specifically, returning a pointer to a local variable whose lifetime has ended. The fact that it "works" and prints `58` is one of the most dangerous aspects of UB: it can appear correct while being fundamentally broken.

---

## Understanding "Undefined Behavior"

In C++, UB means the language standard places **no requirements** on what happens. The program might:
- Crash immediately
- Print garbage values
- Appear to work perfectly
- Work in debug but fail in release
- Work today but break after a compiler update

"No crash" is a completely valid outcome — and often the most misleading one.

---

## How the Call Stack Works

When `foo()` is called, a **stack frame** is pushed containing storage for `a`:

```
During foo():          After foo() returns:
[main's frame  ]       [main's frame  ]
[foo's frame: a=5]     [dead zone: 5 still in bytes]
                                          ↑
                                          p points here
```

When `foo()` returns, the stack pointer moves back — but **the bytes aren't erased**. The `5` is still physically sitting in memory. That's why `*p` reads `5`.

---

## Why Writing `8` Also "Works"

Writing `*p = 8` scribbles into that same dead-but-not-yet-overwritten memory. Since no other function was called in between to reuse that stack space, the write succeeds and you can immediately read back `8`.

**What breaks this:**
1. **Any subsequent function call** — its frame would overwrite that memory, turning `*p` into garbage.
2. **Compiler optimizations** — the compiler knows `a` is dead after `foo()` returns, and may eliminate its storage entirely or generate code that crashes on access.
3. **Different hardware / OS / build flags** — stack layout can vary.

---

## Detection

Modern tooling catches this immediately:

**Compiler warning** (`-Wall`):
```
warning: function returns address of local variable [-Wreturn-local-addr]
```

**AddressSanitizer** (`-fsanitize=address`):
```
ERROR: AddressSanitizer: stack-use-after-return
```

---

## The Correct Fixes

**1. Return by value (preferred):**
```cpp
int foo() {
    int a = 5;
    return a;   // copies the value, not its address
}
```

**2. Heap allocation (when a pointer is truly needed):**
```cpp
int* foo() {
    return new int(5);  // lives until you delete it
}
// caller: delete p;
```

**3. Smart pointer (modern C++):**
```cpp
std::unique_ptr<int> foo() {
    return std::make_unique<int>(5);
}
```

---

## The Bottom Line

Your code "works" only by accident — the stack memory happens not to have been reused yet. It is broken and can fail at any time with seemingly unrelated changes. Always compile with `-Wall -Wextra` and run with `-fsanitize=address,undefined` during development; either one would have flagged this immediately.
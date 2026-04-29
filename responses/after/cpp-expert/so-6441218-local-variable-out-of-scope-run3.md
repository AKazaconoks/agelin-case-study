<!-- after / cpp-expert / so-6441218-local-variable-out-of-scope / run 3 -->

**Duration**: 54.0s
**Strict pass**: false
**Timed out**: false
**Failure reason**: assertion failed

---
Here is the cpp-expert agent's full explanation:

---

**Verdict**: Classic undefined behavior — returning a pointer to a local variable whose lifetime has ended. The code "works" by accident due to stack layout, but is fundamentally broken.

## Why This Is Undefined Behavior

When `foo()` returns, the local variable `a` is destroyed. Its **lifetime has ended** per **[basic.stc.auto]** in the C++ standard. The pointer `&a` now points to memory where no valid object exists. Dereferencing it is **undefined behavior (UB)**.

## Stack Mechanics — Why It "Appears" to Work

1. When `foo()` executes, it allocates stack space for `a` (value `5`)
2. `foo()` returns the address of this stack location
3. When `foo()`'s stack frame is "destroyed," the **stack pointer moves, but the memory isn't zeroed or overwritten immediately**
4. The memory location still contains `5` when `main()` first dereferences `p`
5. Writing `8` to that location succeeds because the memory is still physically accessible — just not *legally* yours

Stack frame destruction is **logical** (the variable's lifetime ends), not **physical** (the bytes remain until overwritten by subsequent calls).

## Why "Appears to Work" Is Dangerous

This is extremely fragile and breaks in countless ways:

- **Different compiler or optimization level**: With `-O2`, the compiler may reuse that stack slot immediately, inline `foo()`, or optimize away the entire function.
- **Intervening function call**:
  ```cpp
  int* p = foo();
  printf("Debug\n");  // Overwrites the stack location
  std::cout << *p;    // Now prints garbage or crashes
  ```
- **Stack canaries/protection**: Platforms with stack smashing detection may terminate the process.
- **Different ABI/calling convention**: Changes stack layout entirely.

## Compiler and Sanitizer Detection

Modern compilers warn about this:

```bash
g++ -Wall -Wextra -Wreturn-local-addr file.cpp
# warning: function returns address of local variable [-Wreturn-local-addr]
```

**AddressSanitizer** catches it at runtime:

```bash
g++ -fsanitize=address file.cpp && ./a.out
# ERROR: AddressSanitizer: stack-use-after-scope
```

## Correct Fixes

**1. Return by value** (preferred):
```cpp
int foo() {
    int a = 5;
    return a;
}
```

**2. Caller-provided reference**:
```cpp
void foo(int& result) {
    result = 5;
}
```

**3. Smart pointer (heap allocation)**:
```cpp
std::unique_ptr<int> foo() {
    return std::make_unique<int>(5);
}
```

**4. Static storage** (if the value must persist across calls):
```cpp
int* foo() {
    static int a = 5;
    return &a;
}
```

---

**Key takeaway**: *Object lifetime* ≠ *memory accessibility*. The C++ standard defines when objects are valid regardless of whether the underlying bytes happen to still hold the expected value. Your code "works" today on your machine — but it is undefined behavior, and any change (compiler, OS, build flags, surrounding code) can silently break it in unpredictable ways.
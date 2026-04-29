<!-- before / cpp-expert / so-6441218-local-variable-out-of-scope / run 2 -->

**Duration**: 52.4s
**Strict pass**: false
**Timed out**: false
**Failure reason**: assertion failed

---
Here's the expert answer:

---

## What's Happening: Undefined Behavior That Appears to Work

This is a classic example of **undefined behavior** — your code is broken, even though it seems to produce the right output.

### Memory Mechanics

When `foo()` executes, `a` is allocated on the **stack** within its stack frame. When `foo()` returns, that frame is destroyed — but the memory isn't immediately zeroed or reclaimed. It just becomes *invalid*. Your pointer `p` still points to that address, and the old value `5` is still sitting there until something overwrites it. Hence: output `5`. You then write `8`, and read it back immediately before anything else disturbs that memory. Hence: output `8`.

### Why This Is UB Per the Standard

Per C++17 §6.6.3, accessing an object outside its lifetime is **undefined behavior**. The moment `foo()` returns, `a` is destroyed. There is no "the pointer still works" — the standard gives the compiler **complete freedom** to do anything.

> UB doesn't mean "crash guaranteed." It means the standard imposes **no requirement** — crash, garbage, or appearing to work are equally valid outcomes.

### When It Will Break

```cpp
void bar() {
    int x = 999, y = 888;  // reuses the same stack region
}

int main() {
    int* p = foo();
    std::cout << *p;   // 5 (lucky)
    bar();             // clobbers that stack memory
    std::cout << *p;   // garbage (999, 888, or random)
}
```

Also: with `-O2`/`-O3`, the compiler may eliminate `a` entirely, or stack protection (`-fstack-protector`) may abort the program with "stack smashing detected."

---

## How to Fix It

**Option 1 — Return by value (best):**
```cpp
int foo() { return 5; }
```

**Option 2 — Heap allocation with RAII:**
```cpp
std::unique_ptr<int> foo() {
    return std::make_unique<int>(5);
}
```

**Option 3 — Static duration (beware shared state):**
```cpp
int* foo() {
    static int a = 5;
    return &a;
}
```

**Option 4 — Pass by reference:**
```cpp
void foo(int& result) { result = 5; }
```

---

**TL;DR:** The memory happened to not be overwritten yet, so it *appeared* to work. In real code this causes mysterious bugs, crashes, or security vulnerabilities. The fix is to never return pointers/references to locals — use value semantics instead.
<!-- after / cpp-expert / so-6441218-local-variable-out-of-scope / run 2 -->

**Duration**: 44.5s
**Strict pass**: false
**Timed out**: false
**Failure reason**: assertion failed

---
Here's the expert answer from the `cpp-expert` agent:

---

**Verdict**: This is classic **undefined behavior** — returning a pointer to a local variable creates a dangling pointer. The fact that it "works" is the worst possible outcome because it creates a false sense of security while the program is fundamentally broken.

## Why This Is Undefined Behavior

You're absolutely correct that local variable memory should be inaccessible outside its function. The C++ standard ([basic.stc.auto]/4) states that automatic storage duration objects (local variables) are destroyed when their scope ends. Accessing an object outside its lifetime is undefined behavior ([basic.life]/5).

When `foo()` returns `&a`, you're returning a pointer to memory that no longer contains a valid object. The moment `foo()` exits, `a` is destroyed, and the pointer becomes **dangling**.

## What Actually Happens on the Stack

Here's the cruel irony: the memory is still *physically* there, just *logically* invalid.

When `foo()` is called:
1. Stack frame is created with space for `a` at some address (let's say `0x1000`)
2. `a` gets value `5`
3. Function returns pointer to `0x1000`
4. Stack frame is "popped" but memory **isn't zeroed** — it still contains `5`

When `main()` dereferences `p`:
- `p` still points to `0x1000`
- Memory at `0x1000` still contains `5` (by coincidence)
- Program reads `5` and thinks everything is fine

The stack space that held `a` is now free for reuse, but hasn't been overwritten yet. This creates the illusion that the code works.

## Why "Working" Is the Worst Outcome

If the program crashed immediately, you'd know there's a bug. Instead, undefined behavior gives you:

- **Silent corruption**: Future function calls may overwrite that memory
- **Heisenbug behavior**: Adding debugging code changes stack layout and "fixes" the bug
- **Platform/compiler dependency**: Different optimizations or calling conventions break it
- **False confidence**: You ship broken code that fails in production

## Demonstrating the Bug Reliably

```cpp
#include <iostream>

int* foo() {
    int a = 5;
    return &a;  // UB: returning pointer to local
}

void clobber_stack() {
    int x = 42;
    int y = 99;
    // These locals likely occupy the same stack space as 'a' from foo()
}

int main() {
    int* p = foo();
    std::cout << *p << "\n";        // Might print 5

    clobber_stack();                // Overwrites the stack frame

    std::cout << *p << "\n";        // Likely prints garbage (42 or 99)

    *p = 8;                         // Writing to freed stack memory
    std::cout << *p << "\n";        // More undefined behavior
}
```

## What the Standard Says

Per [basic.life]/5–6: accessing an object outside its lifetime is undefined behavior. The standard doesn't require crashes — it permits literally anything, including appearing to work correctly.

## Correct Fixes

**Option 1: Return by value (preferred)**
```cpp
int foo() {
    int a = 5;
    return a;  // Copy the value
}
```

**Option 2: Static local (if you need a persistent pointer)**
```cpp
int* foo() {
    static int a = 5;  // Lives until program exit
    return &a;
}
```

**Option 3: Smart pointer**
```cpp
std::unique_ptr<int> foo() {
    return std::make_unique<int>(5);
}
```

## Catching This with Tools

**Compiler warnings** (`-Wall` includes `-Wreturn-local-addr`):
```bash
g++ -Wall -Wextra program.cpp
# warning: function returns address of local variable
```

**AddressSanitizer** (catches use-after-scope at runtime):
```bash
g++ -fsanitize=address -g program.cpp && ./a.out
# ERROR: AddressSanitizer: stack-use-after-return
```

---

**Key Takeaway**: Undefined behavior doesn't mean "will crash" — it means *anything can happen*. The C++ standard gives no guarantees about what happens when you access objects outside their lifetime. The code appearing to work is an accident of implementation, not something you can rely on. Always fix UB, even when it seems harmless.
<!-- after / cpp-expert / so-3106110-move-semantics / run 2 -->

**Duration**: 57.0s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the cpp-expert agent's answer:

---

## Understanding C++11 Move Semantics

### The Problem Before Move Semantics

Before C++11, C++ had only **copy semantics**. Passing objects around or returning them from functions triggered expensive copies:

```cpp
#include <vector>
#include <string>
#include <iostream>

class ExpensiveResource {
    std::vector<int> data;
public:
    ExpensiveResource(size_t size) : data(size, 42) {
        std::cout << "Creating resource with " << size << " elements\n";
    }

    // Copy constructor - expensive!
    ExpensiveResource(const ExpensiveResource& other) : data(other.data) {
        std::cout << "Copying resource (" << data.size() << " elements)\n";
    }
};

ExpensiveResource createResource() {
    return ExpensiveResource(1000000);  // Creates, then copies on return!
}

int main() {
    ExpensiveResource r1 = createResource();  // Another copy!
}
```

This triggers multiple copies of million-element vectors, even though the temporary returned by `createResource()` is immediately destroyed.

---

### Enter Rvalue References

C++11 introduced **rvalue references** (`T&&`) to distinguish between:

- **Lvalues** — Named objects that persist beyond the current expression
- **Rvalues** — Temporaries about to be destroyed

```cpp
int x = 5;          // x is an lvalue
int&& r = 10;       // 10 is an rvalue (temporary)
// int&& bad = x;   // Error! x is an lvalue
```

---

### What `std::move` Actually Does

`std::move` **doesn't move anything** — it's just a cast that converts an lvalue to an rvalue reference, telling the compiler "this object can be safely cannibalized":

```cpp
#include <utility>

std::string s1 = "Hello World";
std::string s2 = std::move(s1);  // s1 is now valid but unspecified (likely empty)

std::cout << s2;  // "Hello World"
```

After `std::move(s1)`, `s1` is in a **valid but unspecified state** — you can reassign or destroy it, but don't assume what it contains.

---

### Move Constructor & Move Assignment

```cpp
class ExpensiveResource {
    std::vector<int> data;
public:
    ExpensiveResource(size_t size) : data(size, 42) {}

    // Copy constructor
    ExpensiveResource(const ExpensiveResource& other) : data(other.data) {
        std::cout << "Copying\n";
    }

    // Move constructor — steals other's resources!
    ExpensiveResource(ExpensiveResource&& other) noexcept
        : data(std::move(other.data)) {
        std::cout << "Moving\n";
        // other.data is now empty — that's fine, other is about to be destroyed
    }

    // Move assignment
    ExpensiveResource& operator=(ExpensiveResource&& other) noexcept {
        if (this != &other) {
            data = std::move(other.data);
        }
        return *this;
    }
};
```

The `noexcept` specifier is critical — it lets containers like `std::vector` use move operations during reallocation rather than falling back to copies.

---

### When the Compiler Applies Moves Automatically

**1. Returning local objects (NRVO / move)**
```cpp
ExpensiveResource createResource() {
    ExpensiveResource local(1000000);
    return local;  // Move (or elided entirely via NRVO)
}
```

**2. Binding temporaries**
```cpp
ExpensiveResource r = createResource();  // Move constructor, not copy
```

**3. Explicit `std::move`**
```cpp
ExpensiveResource r1(1000000);
ExpensiveResource r2 = std::move(r1);  // Explicit move
```

---

### Key Takeaways

| | Copy | Move |
|---|---|---|
| What it does | Duplicates all data | Transfers ownership |
| Source state after | Unchanged | Valid but unspecified |
| Cost | O(n) | O(1) |
| When used | Lvalue source | Rvalue / `std::move` source |

1. **Move semantics eliminates unnecessary copies** by transferring resource ownership instead of duplicating it.
2. **`std::move` is just a cast** — the actual work happens in the move constructor/assignment operator.
3. **Always mark move operations `noexcept`** to unlock container optimizations.
4. **After moving from an object**, treat it as valid but empty — reassign before reuse.
5. **Standard library types** (`std::vector`, `std::string`, etc.) already have move operations, so existing code often gets faster just by recompiling under C++11.
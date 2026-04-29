<!-- before / cpp-expert / so-3106110-move-semantics / run 2 -->

**Duration**: 73.8s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 73.78s > 60s

---
Here is the cpp-expert agent's answer:

---

## Move Semantics in C++11 — A Complete Explanation

### The Problem: Expensive Copying

Before move semantics, C++ only had copy semantics. When you passed objects around or returned them from functions, the compiler would make copies — which could be very expensive for objects managing dynamic memory, file handles, or network connections.

```cpp
std::vector<std::string> createLargeVector() {
    std::vector<std::string> result;
    for (int i = 0; i < 1000000; ++i)
        result.push_back("Some long string " + std::to_string(i));
    return result; // Expensive copy!
}
```

---

### Understanding lvalues and rvalues

- **lvalue**: Has a name, persists beyond the expression, and you can take its address.
- **rvalue**: A temporary that doesn't persist — you cannot take its address.

```cpp
int x = 42;       // x is an lvalue
int y = x + 5;    // x + 5 is an rvalue (temporary result)
```

---

### Rvalue References (`T&&`)

C++11 introduces rvalue references, written `T&&`. They bind exclusively to rvalues (temporaries):

```cpp
int&& rref = 42;       // OK: rvalue reference binds to rvalue
int&& rref2 = x;       // ERROR: cannot bind rvalue reference to lvalue
```

The key insight: if you have an rvalue reference, you **know the object is temporary and safe to "steal" from**.

---

### Move Constructor and Move Assignment Operator

Move semantics are implemented through two special member functions:

```cpp
class MyString {
    char* data;
    size_t size;
public:
    // Copy constructor (expensive — allocates and copies)
    MyString(const MyString& other) {
        size = other.size;
        data = new char[size + 1];
        strcpy(data, other.data);
    }

    // Move constructor (cheap — just steal the pointer)
    MyString(MyString&& other) noexcept {
        data = other.data;      // Steal the pointer
        size = other.size;
        other.data = nullptr;   // Leave source in a valid, empty state
        other.size = 0;
    }

    // Move assignment operator
    MyString& operator=(MyString&& other) noexcept {
        if (this != &other) {
            delete[] data;          // Release our current resource
            data = other.data;      // Steal other's resource
            size = other.size;
            other.data = nullptr;
            other.size = 0;
        }
        return *this;
    }

    ~MyString() { delete[] data; }
};
```

The moved-from object is left in a **valid but unspecified state** — destructible, but not usable in a meaningful way.

---

### `std::move`

`std::move` doesn't move anything — it's simply a **cast from lvalue to rvalue reference**, signalling that you no longer need the object:

```cpp
MyString str1("Hello");
MyString str2 = str1;             // Copy constructor used
MyString str3 = std::move(str1);  // Move constructor used — str1 is now emptied
```

> **Rule of thumb**: Only `std::move` an object when you're sure you don't need it afterward.

---

### When the Compiler Moves Automatically

You don't always need to write `std::move` yourself. The compiler applies move semantics automatically in several cases:

**1. Returning a local variable (NRVO / copy elision)**
```cpp
MyString createString() {
    MyString local("Created locally");
    return local;  // Move constructor used, or copy elided entirely
}
```

**2. Passing a temporary**
```cpp
void use(MyString s) { /* ... */ }

use(MyString("Temp"));             // Move constructor — it's a temporary
use(str1);                         // Copy constructor — str1 still needed
use(std::move(str1));              // Move constructor — you said you're done with str1
```

---

### Practical Examples

**Vector push_back:**
```cpp
std::vector<MyString> vec;
MyString str("Hello");

vec.push_back(str);              // Copy (str still needed)
vec.push_back(std::move(str));   // Move (str not needed anymore)
vec.push_back(MyString("Temp")); // Move (temporary)
vec.emplace_back("Fourth");      // Even better: construct in place, no move needed
```

**Unique pointer ownership transfer:**
```cpp
auto ptr1 = std::make_unique<MyString>("Unique");
auto ptr2 = std::move(ptr1);  // ptr1 is now nullptr, ptr2 owns the resource
```

**Perfect forwarding (advanced):**
```cpp
template<typename T>
void wrapper(T&& arg) {
    someFunction(std::forward<T>(arg));  // Preserves lvalue/rvalue nature
}
```

---

### Best Practices

1. **Mark move operations `noexcept`** — this lets standard containers (like `std::vector`) use moves during reallocation instead of copies.
2. **Follow the Rule of Five**: if you define a destructor, copy constructor, copy assignment, move constructor, or move assignment — consider defining all five.
3. **Don't use a moved-from object** unless you re-assign it first.
4. **Prefer `emplace_back` over `push_back`** when constructing in place.
5. **Trust the compiler**: copy elision (NRVO) often eliminates even the move, making returns free.

---

### Summary

| Concept | What it means |
|---|---|
| lvalue | Named object — copy |
| rvalue | Temporary — safe to steal from |
| `T&&` | Rvalue reference — binds to temporaries |
| Move constructor | Transfer resources instead of copying them |
| `std::move` | Cast lvalue → rvalue reference to enable move |
| `noexcept` on moves | Required for container optimizations |

Move semantics lets you write natural, expressive C++ code that is also efficient — no more choosing between clarity and performance when dealing with resource-owning objects.
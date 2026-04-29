<!-- after / cpp-expert / so-3106110-move-semantics / run 1 -->

**Duration**: 69.6s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 69.62s > 60s

---
Here is the cpp-expert agent's full answer:

---

# Move Semantics in C++: A Complete Guide

Move semantics is one of C++11's most impactful features, enabling efficient transfer of resources without expensive copying.

---

## 1. The Motivation: Why Move Semantics?

Before C++11, returning large objects or passing temporaries was expensive because it always involved copying:

```cpp
// Pre-C++11: Expensive copying
std::vector<int> create_big_vector() {
    std::vector<int> v(1000000, 42);
    return v;  // Expensive copy!
}

std::vector<int> result = create_big_vector();  // Another copy!
```

Move semantics solves this by allowing us to "steal" resources from temporaries and objects we're done with, rather than copying them.

---

## 2. Lvalues vs Rvalues and Rvalue References

**Lvalues** have names and persistent addresses:
```cpp
int x = 42;
std::string name = "hello";
```

**Rvalues** are temporaries without persistent addresses:
```cpp
42                  // literal rvalue
x + 1               // expression rvalue
std::string("tmp")  // temporary rvalue
create_big_vector() // function return rvalue
```

**Rvalue references** (`&&`) bind to rvalues and enable move semantics:
```cpp
int&& rref = 42;       // OK
int&& rref2 = x + 1;   // OK
// int&& rref3 = x;    // Error: can't bind to lvalue
```

---

## 3. Move Constructor and Move Assignment

Here's a simple dynamic array class showing copy vs. move:

```cpp
#include <iostream>
#include <utility>
#include <algorithm>

class DynamicArray {
    int*   data_;
    size_t size_;
public:
    explicit DynamicArray(size_t size)
        : data_(new int[size]), size_(size) {}

    ~DynamicArray() { delete[] data_; }

    // Copy constructor (expensive: deep copy)
    DynamicArray(const DynamicArray& other)
        : data_(new int[other.size_]), size_(other.size_) {
        std::copy(other.data_, other.data_ + size_, data_);
    }

    // Copy assignment (expensive)
    DynamicArray& operator=(const DynamicArray& other) {
        if (this != &other) {
            delete[] data_;
            size_ = other.size_;
            data_ = new int[size_];
            std::copy(other.data_, other.data_ + size_, data_);
        }
        return *this;
    }

    // Move constructor (cheap: steal the pointer)
    DynamicArray(DynamicArray&& other) noexcept
        : data_(other.data_), size_(other.size_) {
        other.data_ = nullptr;
        other.size_ = 0;
    }

    // Move assignment (cheap)
    DynamicArray& operator=(DynamicArray&& other) noexcept {
        if (this != &other) {
            delete[] data_;
            data_ = other.data_;
            size_ = other.size_;
            other.data_ = nullptr;
            other.size_ = 0;
        }
        return *this;
    }

    size_t size() const { return size_; }
};
```

---

## 4. `std::move` — Casting Lvalues to Rvalues

`std::move` **doesn't move anything** — it's purely a cast that converts an lvalue into an rvalue reference, signalling "I'm done with this, feel free to steal its guts":

```cpp
DynamicArray arr1(500);
DynamicArray arr2 = arr1;            // Copy constructor (arr1 is lvalue)
DynamicArray arr3 = std::move(arr1); // Move constructor (arr1 cast to rvalue)
// arr1.data_ is now nullptr — don't read it again unless you re-assign it
```

Standard containers benefit immediately:
```cpp
std::vector<std::string> vec;
std::string name = "Alice";

vec.push_back(name);             // Copy — name still usable
vec.push_back(std::move(name));  // Move — name is now empty string
vec.push_back("Bob");            // Move from temporary
```

---

## 5. Important Rules and Gotchas

### Rule of Five
If you define any one of these, define all five:

| # | Special member |
|---|----------------|
| 1 | Destructor |
| 2 | Copy constructor |
| 3 | Copy assignment operator |
| 4 | **Move constructor** |
| 5 | **Move assignment operator** |

### Mark moves `noexcept`
Without `noexcept`, `std::vector` will fall back to the copy constructor during reallocation (for strong exception-safety). With it, you get the cheap O(1) move:
```cpp
DynamicArray(DynamicArray&& other) noexcept;  // vector can use the move
```

### Moved-from state
After a move, the source is in a **valid but unspecified** state. You can re-assign it or destroy it — just don't read its contents:
```cpp
std::string s = "hello";
std::string t = std::move(s);
// s is valid (probably empty) — safe to re-assign:
s = "world";
```

### Don't move `const` objects
`const T&&` degrades to a copy because the move constructor can't modify a `const` source.

### Don't move cheap types
`std::move` on an `int` or pointer is pointless — just let it copy.

---

## Performance Summary

Move semantics turns O(n) operations into O(1) for resource-owning types:

- `std::vector` reallocation: moves strings instead of copying them
- Function returns: eliminates temporary copies (complements NRVO)
- `emplace_back` / `push_back` with `std::move`: inserts without an extra heap allocation

This gives C++ competitive performance with GC languages for many workloads, while retaining zero-overhead abstractions.
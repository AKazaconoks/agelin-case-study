<!-- after / cpp-expert / so-22146094-pointer-vs-object / run 3 -->

**Duration**: 55.6s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here's the answer from the `cpp-expert` agent:

---

# Stack vs Heap in C++: A Guide for Java Developers

**TL;DR**: In C++, prefer stack allocation (`Object obj;`) by default. Use heap allocation only when you need objects to outlive their scope, handle large objects, or enable polymorphism. When you do need heap allocation, use smart pointers (`std::unique_ptr`, `std::shared_ptr`), never raw `new`/`delete`.

---

## The Fundamental Difference

```cpp
// Stack allocation - automatic cleanup
Object myObject;  // Lives on stack, destroyed when scope ends

// Heap allocation - manual cleanup required
Object* myObject = new Object;  // Lives on heap until you delete it
delete myObject;  // YOU must remember this
```

**Stack objects** are automatically destroyed when they go out of scope. **Heap objects** live until you explicitly `delete` them.

---

## Why Java Intuition Misleads You

In Java, everything except primitives is a reference to a heap-allocated object, and the GC handles cleanup. This leads Java developers to think "`new` is normal" in C++ — but **this is wrong**:

```cpp
// WRONG - Java-style thinking
std::string* str = new std::string("hello");  // Unnecessary heap allocation
delete str;  // Easy to forget → memory leak

// RIGHT - C++ idiom
std::string str = "hello";  // Stack allocation, automatic cleanup
```

---

## Modern C++ Guidance: Value Semantics First

Default to stack allocation. The compiler handles object lifetime better than manual `new`/`delete`:

```cpp
std::vector<int> numbers;
std::string name = "Alice";
MyClass processor;
// All automatically destroyed at end of scope
```

Avoid raw `new`/`delete` entirely in modern C++.

---

## When Heap Allocation IS Appropriate

### 1. Objects Must Outlive Their Scope
```cpp
std::unique_ptr<Database> createConnection() {
    return std::make_unique<Database>("connection_string");
    // Object survives the function return
}
```

### 2. Large Objects (Stack Overflow Risk)
```cpp
// BAD - might overflow stack
int hugeArray[1000000];

// GOOD
auto hugeArray = std::make_unique<std::array<int, 1000000>>();
```

### 3. Polymorphism via Base Pointers
```cpp
std::unique_ptr<Animal> pet;
if (wantsDog) pet = std::make_unique<Dog>();
else          pet = std::make_unique<Cat>();
pet->makeSound();  // Calls the correct override at runtime
```

### 4. Optional/Nullable Objects
```cpp
std::unique_ptr<ExpensiveResource> resource;  // Starts as nullptr
if (needsResource) resource = std::make_unique<ExpensiveResource>();
```

---

## Smart Pointers: The Right Way to Own Heap Objects

```cpp
// Sole ownership - most common
auto obj = std::make_unique<MyClass>();

// Shared ownership - only when actually needed
auto shared1 = std::make_shared<MyClass>();
auto shared2 = shared1;  // Both own the object; destroyed when last owner is gone

// Don't do this in modern C++
MyClass* raw = new MyClass();  // Raw owning pointer = bad practice
```

Smart pointers `delete` the object automatically when the last owner goes out of scope.

---

## Syntax: `.` vs `->`

This is purely a dereferencing convenience — **not** a performance distinction:

```cpp
MyClass  obj;
MyClass* ptr = &obj;

obj.method();    // Direct access
ptr->method();   // Pointer access (same speed)
(*ptr).method(); // Exactly equivalent to ptr->
```

---

## Addressing Your Misconception

> "I would assume it has to do with efficiency and speed since we get direct access to the memory address."

**No.** Heap allocation is actually *slower* than stack allocation (it requires a system call). Pointers exist for lifetime control, polymorphism, and optional ownership — not for speed. If anything, unnecessary `new` is a performance *anti-pattern*.

---

## Java → C++ Mental Model

| Java | C++ equivalent |
|------|----------------|
| `MyClass obj = new MyClass()` | `MyClass obj;` (stack) |
| Factory returning an object | `std::unique_ptr<MyClass>` |
| `null` reference | `std::unique_ptr` (empty) or `std::optional` |
| GC handles cleanup | Destructor called automatically at end of scope |

**Rule of thumb**: "Do I need this object to outlive its current scope?" If no → stack. If yes → `std::make_unique`.
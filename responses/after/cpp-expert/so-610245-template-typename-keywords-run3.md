<!-- after / cpp-expert / so-610245-template-typename-keywords / run 3 -->

**Duration**: 65.3s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 65.30s > 60s

---
Here is the cpp-expert's full answer:

---

## Understanding `typename` and `template` Keywords with Dependent Names

### What Are Dependent Names?

A **dependent name** is any name whose meaning depends on a template parameter. The compiler cannot resolve these names until instantiation because their interpretation depends on the concrete types provided.

```cpp
template<typename T>
void example() {
    T::member;              // dependent — depends on T
    std::vector<int> v;     // non-dependent — always means the same thing
    T::template func<U>();  // dependent, requiring disambiguation
}
```

---

### Two-Phase Name Lookup

C++ uses **two-phase lookup** for templates:

- **Phase 1 (template definition):** Non-dependent names are looked up immediately. Dependent names are noted but not resolved. Basic syntax checking occurs.
- **Phase 2 (template instantiation):** Dependent names are looked up using the actual template arguments.

```cpp
void func() { }

template<typename T>
void test() {
    func();     // Non-dependent: resolved in phase 1
    T::func();  // Dependent: resolved in phase 2
}

void func(int) { }  // NOT found for the func() call above — phase 1 already resolved it
```

---

### When `typename` Is Required

`typename` tells the compiler that a dependent qualified name refers to a **type**, not a value or function.

| Situation | `typename` |
|---|---|
| Dependent name in a type context (`T::value_type`) | **Required** |
| Template parameter itself (`T`) | Forbidden |
| Base class specification | Forbidden |
| Member initialization list | Forbidden |

```cpp
template<typename T>
class Example {
    typename T::value_type data;     // REQUIRED
    typename T::iterator   it;       // REQUIRED

    void func() {
        typename T::size_type size = 0;           // REQUIRED
        typedef typename T::value_type value_t;   // REQUIRED
        T::static_member = 5;                     // OK — not a type context
    }
};

template<typename T>
class Derived : public T::base_type {  // FORBIDDEN in base class list
public:
    Derived() : T::base_type() { }    // FORBIDDEN in mem-init list
};
```

---

### When `template` Is Required

The `template` keyword disambiguates a `<` after a dependent name: it means "this is a template argument list, not a less-than operator."

**Required** when a dependent name is followed by `<` and the name refers to a template, accessed via `->`, `.`, or `::`.

```cpp
template<typename T>
void example(T& obj) {
    obj.template func<int>();           // member function template
    T::template static_func<int>();     // static member template
    typename T::template nested<int> x; // nested class template
}
```

---

### Fixing Your Example

Your broken line:
```cpp
typedef Tail::inUnion<U> dummy;
```

**Both** keywords are needed:
- `template` — because `inUnion` is a template accessed via `::`, so `<U>` must be parsed as template arguments
- `typename` — because the whole expression is used as a type in a `typedef`

```cpp
template <typename T, typename Tail>
struct UnionNode : public Tail {
    template<typename U>
    struct inUnion {
        //       ^^^^^^^^ typename  ^^^^^^^^ template
        typedef typename Tail::template inUnion<U> dummy;
    };
    template<> struct inUnion<T> { };
};

template <typename T>
struct UnionNode<T, void> {
    template<typename U> struct inUnion;
    template<> struct inUnion<T> { };
};
```

---

### Common Patterns

```cpp
template<typename T>
class Container {
    typename T::value_type data_;
    typename T::size_type  size_;

    template<typename U>
    void process() {
        // Multiple disambiguators in one declaration
        typedef typename T::template allocator<U> alloc_t;

        // Member function call on dependent type
        this->template func<U>();
    }
};
```

Dependent base classes are a common trap:

```cpp
template<typename T>
class Derived : public Base<T> {
    void test() {
        typename Base<T>::value_type x;     // typename needed
        this->template func<int>();          // template needed
        Base<T>::template func<int>();       // template needed
    }
};
```

---

### Key Takeaways

1. **`typename`** is needed whenever a dependent qualified name (`T::X`) is used as a type — except in base class lists and mem-init lists where it's forbidden.
2. **`template`** is needed whenever a dependent name is followed by `<` and that `<` starts a template argument list.
3. Both keywords are **disambiguators** — the parser genuinely cannot tell without them whether `T::foo<bar>` is `(T::foo) < (bar)` or `T::foo<bar>` instantiated with `bar`.
4. C++20 relaxes some `typename` requirements in contexts where a type is unambiguously expected.
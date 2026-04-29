<!-- before / cpp-expert / so-610245-template-typename-keywords / run 1 -->

**Duration**: 67.0s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 66.99s > 60s

---
Here is the cpp-expert agent's comprehensive answer:

---

# Dependent Names and the `typename`/`template` Keywords in C++ Templates

## What are Dependent Names?

A **dependent name** is a name whose lookup depends on template parameters — the compiler cannot determine what the name refers to until template instantiation occurs.

```cpp
template<typename T>
void foo() {
    T::value;                  // dependent name - depends on T
    std::vector<int>;          // non-dependent name - always the same
    T::template bar<int>();    // dependent template name
    typename T::type x;        // dependent type name
}
```

---

## Why Does the Compiler Need Hints? (Two-Phase Lookup)

C++ uses **two-phase lookup** for templates:

1. **Phase 1** (template definition): The compiler parses the template and resolves non-dependent names.
2. **Phase 2** (template instantiation): The compiler resolves dependent names.

During Phase 1, the compiler must assign a **syntactic category** to every name (type? template? value?) — but it hasn't seen the template arguments yet. Consider:

```cpp
template<typename T>
void ambiguous() {
    T::foo * bar;  // Multiplication: (T::foo) * bar ?
                   // Or pointer declaration: T::foo* bar ?
}
```

Without additional hints, this is genuinely ambiguous. That's why `typename` and `template` exist.

---

## The `typename` Keyword — Dependent Type Names

Add `typename` before a dependent qualified name that refers to a **type**:

```cpp
template<typename T>
class Example {
    typename T::iterator   it;      // ✅ typename needed
    typename T::value_type value;   // ✅ typename needed
    // T::iterator it;              // ❌ compiler assumes it's a value

    void func() {
        typename T::size_type size = container.size();          // ✅
        std::vector<typename T::value_type> vec;                // ✅
    }
};
```

---

## The `template` Keyword — Dependent Template Names

Add `template` before a dependent qualified name that refers to a **template** (i.e., when followed by `<`):

```cpp
template<typename T>
class Example {
    void func() {
        T::template inUnion<int> x;      // ✅ template needed
        // T::inUnion<int> x;            // ❌ compiler parses < as less-than

        typename T::template nested<int>::type value;  // ✅ both keywords
    }

    template<typename U>
    void generic_func() {
        this->template some_method<U>();  // ✅
        Base::template method<U>();       // ✅
    }
};
```

---

## Fixing Your Specific Code

Your original problem:

```cpp
template<typename U> struct inUnion {
    typedef Tail::inUnion<U> dummy;  // ❌ Two problems
};
```

**Corrected:**

```cpp
template<typename U> struct inUnion {
    typedef typename Tail::template inUnion<U> dummy;
    //      ^~~~~~~~         ^~~~~~~~~
    //      |                "inUnion is a template; <U> is template args, not less-than"
    //      "the result of Tail::template inUnion<U> is a type"
};
```

Both keywords are required:
- **`template`**: tells the compiler `inUnion` is a template, so `<U>` is a template argument list, not a less-than comparison.
- **`typename`**: tells the compiler that `Tail::template inUnion<U>` names a type, not a value or function.

---

## Complete Corrected Code

```cpp
template <typename T, typename Tail>
struct UnionNode : public Tail {
    template<typename U>
    struct inUnion {
        typedef typename Tail::template inUnion<U> dummy;  // ✅
    };
    template<> struct inUnion<T> { };
};

template <typename T>
struct UnionNode<T, void> {
    template<typename U> struct inUnion;    // intentionally not defined
    template<> struct inUnion<T> { };
};
```

---

## Common Patterns and Rules of Thumb

### Dependent base classes
```cpp
template<typename T>
class Derived : public Base<T> {
    void func() {
        this->template method<int>();      // ✅ dependent base member template
        typename Base<T>::type x;         // ✅ dependent base type
    }
};
```

### Chaining multiple keywords
```cpp
template<typename T>
void complex_example() {
    typename T::template Container<int>::template iterator<double> it;
    //^~~~~~~~  ^~~~~~~~~                  ^~~~~~~~~
}
```

---

## Quick Reference

| Situation | `typename`? | `template`? |
|---|---|---|
| `T::type_name` | Yes | No |
| `T::template_name<Args>` | No | Yes |
| `typename T::template_name<Args>` (result is a type) | Yes | Yes |
| `T::value` | No | No |

**Memory aid:**
- `typename` = "This dependent name is a **type**"
- `template` = "This dependent name is a **template**"

---

## C++20 Notes

The fundamental two-phase lookup rules are unchanged in C++20. Abbreviated function templates (`auto` parameters) and concepts reduce *some* boilerplate, but `typename` and `template` on dependent names are still required in the same situations. No relaxation was introduced for this specific area.
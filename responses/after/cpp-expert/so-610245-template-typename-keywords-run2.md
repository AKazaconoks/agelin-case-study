<!-- after / cpp-expert / so-610245-template-typename-keywords / run 2 -->

**Duration**: 68.8s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 68.81s > 60s

---
Here is the answer from the `cpp-expert` agent:

---

# When and Why to Use `typename` and `template` with Dependent Names in C++ Templates

## What are Dependent Names?

A **dependent name** is a name whose meaning depends on template parameters and cannot be resolved until the template is instantiated. The compiler encounters these names during template definition but must defer their lookup until template instantiation when the actual types are known.

```cpp
template<typename T>
void example() {
    T::value;           // dependent name - depends on T
    std::vector<int>;   // non-dependent name - meaning is fixed
}
```

## The Core Problem: Ambiguous Parsing

The compiler faces a fundamental parsing ambiguity with dependent names. Consider this line from your code:

```cpp
typedef Tail::inUnion<U> dummy;
```

The compiler doesn't know if `inUnion` is:
1. A **template** (so `<U>` are template arguments)
2. A **variable** (so `<` starts a less-than comparison)

Similarly, it doesn't know if `Tail::inUnion<U>` refers to:
1. A **type** (suitable for `typedef`)
2. A **value** or **function**

## The Solution for Your Code

```cpp
template <typename T, typename Tail>
struct UnionNode : public Tail {
    template<typename U> struct inUnion {
        // Fixed: both typename and template keywords needed
        typedef typename Tail::template inUnion<U> dummy; 
    };
    template<> struct inUnion<T> { };
};
```

Breaking it down:
- `template` tells the compiler that `inUnion` is a template
- `typename` tells the compiler that `Tail::template inUnion<U>` names a type

## When to Use `typename`

Use `typename` when a dependent name refers to a **type**:

```cpp
template<typename T>
void func() {
    typename T::value_type x;        // T::value_type is a type
    typename T::iterator it;         // T::iterator is a type
    
    // Error without typename:
    // T::value_type x;  // compiler assumes this is a value, not a type
}
```

**Rule**: Any dependent qualified name that refers to a type must be preceded by `typename`, except in specific contexts (see exceptions below).

## When to Use `template`

Use `template` when a dependent name refers to a **template**:

```cpp
template<typename T>
void func() {
    T::template create<int>();           // create is a function template
    typename T::template Container<int>; // Container is a class template
    
    // Error without template:
    // T::create<int>();  // < parsed as less-than operator
}
```

**Rule**: When accessing a template through a dependent qualified name, use `template` before the template name.

## When Both Keywords Are Needed

When a dependent name refers to a **type produced by a template**:

```cpp
template<typename Container>
void process() {
    // Both keywords needed:
    using ValueType = typename Container::template rebind<int>::type;
    
    // Breakdown:
    // - rebind is a template (needs 'template')
    // - rebind<int>::type is a type (needs 'typename')
}

// Real-world example with allocators:
template<typename Alloc>
void example() {
    using IntAlloc = typename Alloc::template rebind<int>::other;
}
```

## Where These Keywords Are NOT Required

```cpp
template<typename T>
struct Example : T::BaseClass {        // Base class list - no typename needed

    Example() : T::BaseClass() { }     // Member initializer - no typename needed
    
    template<typename U>
    void func(typename T::value_type param) { } // Parameter type - typename required
};
```

**Exception contexts** (where `typename` is forbidden or unnecessary):
- Base class specifications
- Member initializer lists
- `using` directive bases (but not alias declarations)

## C++20 and Concepts

C++20 doesn't fundamentally change the `typename`/`template` rules. Concepts help with constraints and error messages but don't change parsing disambiguation — you still need both keywords in the same situations.

## Common Pitfalls

**Forgetting `template` with function templates:**
```cpp
T::create<int>();          // Error: < parsed as less-than
T::template create<int>(); // OK
```

**Using `typename` where forbidden:**
```cpp
struct Wrong : typename T::Base { };  // Error: not allowed in base list
struct Correct : T::Base { };         // OK
```

**Missing `typename` for type names:**
```cpp
T::value_type x;          // Error: assumed to be a value
typename T::value_type x; // OK
```

## Summary

| What you're naming | Keyword(s) needed |
|---|---|
| Dependent qualified **type** | `typename` |
| Dependent qualified **template** | `template` |
| Dependent qualified **type via a template** | `typename` … `template` |

**The fix for your specific line:**
```cpp
typedef typename Tail::template inUnion<U> dummy;
```

These disambiguation keywords exist because C++ must parse templates without performing full name lookup at definition time — the compiler has to know the grammatical role of each token before it knows the actual types involved.
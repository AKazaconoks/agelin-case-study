<!-- after / cpp-expert / so-610245-template-typename-keywords / run 1 -->

**Duration**: 55.0s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
## The `typename` and `template` Keywords in Template Dependent Name Resolution

Your issue stems from C++'s **two-phase lookup** system for templates. The compiler can't determine what `Tail::inUnion<U>` refers to during the initial parsing phase, so you need to explicitly disambiguate it.

---

### What Are Dependent Names?

A **dependent name** is any name that depends on a template parameter and cannot be resolved until template instantiation. In your code:

- `Tail` is a template parameter, so `Tail::inUnion` is a dependent name
- `U` is a template parameter, so anything involving `U` is dependent
- `Tail::inUnion<U>` combines both dependencies

---

### Why the Compiler Needs Help

During **phase-1 parsing** (before instantiation), the compiler doesn't know what `Tail` will be. Consider these possibilities:

```cpp
struct BadTail {
    static int inUnion;  // inUnion is a variable
};

struct GoodTail {
    template<typename> struct inUnion { };  // inUnion is a class template
};
```

When the compiler sees `Tail::inUnion<U>`, it doesn't know if this means:

1. `(Tail::inUnion) < U` — comparison with variable `inUnion`
2. `Tail::inUnion<U>` — instantiation of class template `inUnion`

---

### The Fix: Both `template` and `typename`

```cpp
template <typename T, typename Tail>
struct UnionNode : public Tail {
    template<typename U> struct inUnion {
        // Fixed: template + typename
        typedef typename Tail::template inUnion<U> dummy;
    };
    template<> struct inUnion<T> { };
};
```

**Why both?**
- `template` goes right before `inUnion` to tell the compiler it's a template — so `<U>` is a template argument list, not a less-than comparison
- `typename` goes at the front to tell the compiler the whole expression `Tail::template inUnion<U>` names a **type**, not a value or function

---

### The Grammar Rules

| Keyword | When to use | Example |
|---|---|---|
| `template` | Dependent name is a template being instantiated | `obj.template func<T>()` |
| `typename` | Dependent qualified name is a type | `typename T::value_type` |
| Both | Dependent template instantiation names a type | `typename T::template inner<U>` |

```cpp
template<typename T>
void example() {
    typename T::value_type v;                      // dependent type
    obj.template func<int>();                      // dependent member function template
    typename T::template rebind<double> x;         // dependent nested class template as type
}
```

---

### When You Do NOT Need These Keywords

1. **Non-dependent names** (no template parameters involved):
   ```cpp
   std::vector<int>::iterator it;  // std::vector<int> is not dependent
   ```

2. **In a non-template context** — the compiler can look things up directly.

3. **C++20** relaxes some of these requirements: in certain contexts the compiler can now infer that a name must be a template, reducing the need for explicit `template`.

---

### Base-Class Lookup Caveat

Because `UnionNode` inherits from the **dependent base** `Tail`, members inherited from `Tail` are not considered during unqualified name lookup in phase 1. You must always use the fully qualified `Tail::` form, which is why simply writing `inUnion<U>` inside the class body wouldn't find the base-class template either.

---

### Complete Working Code

```cpp
template <typename T, typename Tail>
struct UnionNode : public Tail {
    template<typename U> struct inUnion {
        typedef typename Tail::template inUnion<U> dummy;
        // C++11 alternative:
        // using dummy = typename Tail::template inUnion<U>;
    };
    template<> struct inUnion<T> { };
};

template <typename T>
struct UnionNode<T, void> {
    template<typename U> struct inUnion;   // intentionally undefined
    template<> struct inUnion<T> { };      // specialization only for T
};
```

The key insight: C++'s two-phase lookup commits to parsing a template body **before** knowing what its parameters are substituted with. `typename` and `template` are your way of telling the parser "trust me — this dependent name is a type / this is a template-id" so it can build a valid parse tree in phase 1.
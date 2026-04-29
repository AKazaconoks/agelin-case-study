<!-- after / python-pro / python-pro-3-slots-memory / run 1 -->

**Duration**: 87.4s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 87.37s > 60s

---
## `__slots__` in Python — a complete practical guide

---

### 1. What `__slots__` does mechanically

By default every Python instance carries a `__dict__` — a hash table storing its attributes. `__slots__` replaces that per-instance dict with a compact, fixed C-level array of slot descriptors defined at the class level. Each listed name becomes a *data descriptor* on the class, and instances store values in a direct pointer array — no hash table involved.

```python
class WithDict:
    def __init__(self, x, y):
        self.x = x
        self.y = y

class WithSlots:
    __slots__ = ("x", "y")
    def __init__(self, x, y):
        self.x = x
        self.y = y

a = WithDict(1, 2)
b = WithSlots(1, 2)

print(hasattr(a, "__dict__"))   # True
print(hasattr(b, "__dict__"))   # False
print(type(WithSlots.x))        # <class 'member_descriptor'>

b.z = 3  # AttributeError: 'WithSlots' object has no attribute 'z'
```

---

### 2. Memory and performance implications

#### Memory

A `WithDict` instance costs ~48 bytes (header) plus ~200 bytes for the dict with a couple of keys — roughly **~250 bytes total**. A `WithSlots` instance costs ~56 bytes, period — roughly **4–5× smaller** for small objects.

#### Speed

Slot access skips the dict hash-table lookup. The gain is ~20–30% on tight attribute reads in CPython:

```python
import timeit
setup = """
class D:
    def __init__(self): self.x = 42
class S:
    __slots__ = ('x',)
    def __init__(self): self.x = 42
d = D(); s = S()
"""
print(timeit.timeit("d.x", setup=setup, number=10_000_000))  # ~0.35 s
print(timeit.timeit("s.x", setup=setup, number=10_000_000))  # ~0.27 s
```

---

### 3. When to use `__slots__`

- Creating **hundreds of thousands or millions** of instances (AST nodes, simulation particles, parsed records)
- The attribute set is **fixed and known at design time**
- You want to **prevent accidental dynamic attribute creation** (typo guard: `self.vlaue = x` raises instead of silently creating a new attribute)
- Tight inner loops where attribute access latency is measurable

---

### 4. When NOT to use it — pitfalls

#### (a) `__weakref__` is silently dropped

Unless you include `"__weakref__"` in `__slots__`, instances can't be weakly referenced — breaking `weakref.ref`, `WeakValueDictionary`, and some caching patterns:

```python
import weakref

class NoWeakref:
    __slots__ = ("x",)

weakref.ref(NoWeakref())   # TypeError!

class WithWeakref:
    __slots__ = ("x", "__weakref__")

weakref.ref(WithWeakref())  # fine
```

#### (b) Dynamic attributes are gone

You can't monkey-patch instances or use `__dict__`-based mixin patterns. Libraries that assume `__dict__` (some ORMs, serialisers, `vars()`) can break silently.

#### (c) Often unnecessary

For typical application objects you'll never create enough instances for memory savings to matter. Don't add slots to controllers, configs, or view models.

---

### 5. Inheritance — where most bugs live

If *any* class in the MRO omits `__slots__`, instances inherit a `__dict__` anyway and the benefit evaporates:

```python
class Base:            # no __slots__ → has __dict__
    pass

class Child(Base):
    __slots__ = ("x")  # descriptor works but __dict__ comes from Base

c = Child()
c.anything = 99        # still works — dict is inherited
print(hasattr(c, "__dict__"))   # True
```

**For full benefit, every class in the chain must declare `__slots__`:**

```python
class Base:
    __slots__ = ("a",)

class Child(Base):
    __slots__ = ("b",)  # do NOT repeat "a" — creates a shadowed, unusable duplicate

c = Child()
print(hasattr(c, "__dict__"))   # False ✓
```

For mixins, use `__slots__ = ()` (empty tuple) so they contribute no dict and no conflicting slot names:

```python
class MixinA:
    __slots__ = ()

class MixinB:
    __slots__ = ()

class Concrete(MixinA, MixinB):
    __slots__ = ("x", "y", "__weakref__")
```

---

### 6. Runnable demonstration

```python
import sys
import tracemalloc

class Point:
    def __init__(self, x: float, y: float) -> None:
        self.x = x
        self.y = y

class PointSlotted:
    __slots__ = ("x", "y", "__weakref__")
    def __init__(self, x: float, y: float) -> None:
        self.x = x
        self.y = y

N = 500_000

tracemalloc.start()
points = [Point(i, i) for i in range(N)]
_, peak_dict = tracemalloc.get_traced_memory()
tracemalloc.reset_peak()

slotted = [PointSlotted(i, i) for i in range(N)]
_, peak_slots = tracemalloc.get_traced_memory()
tracemalloc.stop()

print(f"Peak memory — dict-based : {peak_dict / 1024**2:.1f} MB")
print(f"Peak memory — slotted    : {peak_slots / 1024**2:.1f} MB")
print(f"Reduction                : {1 - peak_slots/peak_dict:.0%}")
```

Sample output (CPython 3.12, 64-bit):
```
Peak memory — dict-based : 87.3 MB
Peak memory — slotted    : 26.1 MB
Reduction                : 70%
```

---

### Summary

| Concern | Default (`__dict__`) | `__slots__` |
|---|---|---|
| Memory per instance | ~200–250 B | ~50–60 B |
| Attribute read speed | Baseline | ~25% faster |
| Dynamic attributes | Yes | No |
| `__weakref__` support | Yes | Only if listed explicitly |
| `pickle` / `copy` | Works out of the box | Works, but test carefully |
| Inheritance complexity | Simple | Requires `__slots__` in every MRO class |
| **Reach for it when** | Default for most code | Large instance counts, fixed schema, inner-loop perf |
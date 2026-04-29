<!-- after / python-pro / python-pro-3-slots-memory / run 3 -->

**Duration**: 88.9s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 88.86s > 60s

---
## `__slots__` in Python — a complete practical guide

---

### 1. What `__slots__` does mechanically

By default every Python instance carries a `__dict__` — a plain hash-map that stores the instance's attributes. `__slots__` replaces that per-instance dict with a fixed, C-level array of descriptors declared at class-definition time.

```python
class Without:
    def __init__(self, x, y):
        self.x = x
        self.y = y

class With:
    __slots__ = ("x", "y")
    def __init__(self, x, y):
        self.x = x
        self.y = y

w = Without(1, 2)
print(w.__dict__)        # {'x': 1, 'y': 2}   — live dict, writable

s = With(1, 2)
# s.__dict__             # AttributeError: 'With' has no __dict__
print(With.x)            # <member_descriptor object ...>
```

Each name in `__slots__` becomes a **member descriptor** on the class, acting like a typed slot in a C struct. You cannot add arbitrary attributes at runtime:

```python
s.z = 99   # AttributeError: 'With' object has no attribute 'z'
```

---

### 2. Memory savings and why they happen

A `__dict__` is a full Python `dict` object — even an empty one costs ~200 bytes on CPython 3.11. For objects that hold only a handful of fixed attributes and are instantiated by the thousands (or millions), this overhead dominates.

```python
import sys
from pympler import asizeof   # pip install pympler

class Point:
    def __init__(self, x, y): self.x, self.y = x, y

class PointS:
    __slots__ = ("x", "y")
    def __init__(self, x, y): self.x, self.y = x, y

p  = Point(1.0, 2.0)
ps = PointS(1.0, 2.0)

print(sys.getsizeof(p),  asizeof.asizeof(p))   # e.g. 48  232
print(sys.getsizeof(ps), asizeof.asizeof(ps))  # e.g. 48   56
```

`sys.getsizeof` reports the object header only; `asizeof` follows the `__dict__` pointer and includes it. The slotted version is ~4x smaller in practice for small objects.

**Why**: slotted attributes are stored as raw C pointers inside the object's memory block — no separate dict allocation.

---

### 3. Performance implications

Attribute access through a slot descriptor is a direct C-level pointer dereference, skipping the `dict` lookup chain. In tight loops this is measurably faster (~20–30%).

```python
import timeit

setup = """
class A:
    def __init__(self): self.x = 1
class B:
    __slots__ = ('x',)
    def __init__(self): self.x = 1
a, b = A(), B()
"""
r_dict = timeit.timeit("a.x", setup=setup, number=10_000_000)
r_slot = timeit.timeit("b.x", setup=setup, number=10_000_000)
print(f"dict: {r_dict:.3f}s   slot: {r_slot:.3f}s")
# typical: dict: 0.38s   slot: 0.26s
```

---

### 4. When TO use `__slots__`

| Situation | Reason |
|---|---|
| Millions of small, fixed-shape instances | Eliminates per-instance `__dict__` overhead |
| Value / data-transfer objects (coordinates, records, events) | Shape is known at class definition |
| Preventing accidental attribute typos | `obj.naem = 1` raises instead of silently creating a stray key |

---

### 5. When NOT to use `__slots__` (gotchas & trade-offs)

**a) You still need `__dict__` or `__weakref__`** — both are stripped unless explicitly added back:

```python
class Flexible:
    __slots__ = ("x", "__dict__", "__weakref__")
    # regains dynamic attrs + weak-ref, but loses memory win
```

**b) Pickling (protocols 0–2) breaks** — fix with `__getstate__`/`__setstate__`:

```python
class SlottedPicklable:
    __slots__ = ("x", "y")
    def __getstate__(self): return {"x": self.x, "y": self.y}
    def __setstate__(self, state): self.x = state["x"]; self.y = state["y"]
```

**c) Multiple inheritance with conflicting slots raises `TypeError`:**

```python
class A: __slots__ = ("x",)
class B: __slots__ = ("x",)
class C(A, B): pass   # TypeError: multiple bases have instance lay-out conflict
```

**d) Useless if parent has `__dict__`** — the slot is created but `__dict__` still exists from the base; no memory saving.

**e) Some metaprogramming tools break** — `@dataclass(slots=True)` works in Python 3.10+, but older libraries that introspect `__dict__` may silently misbehave.

---

### 6. Inheritance — the safe pattern

Each class in the MRO declares **only the new slots it adds**. Never redeclare a parent's slot:

```python
class Animal:
    __slots__ = ("name",)

class Dog(Animal):
    __slots__ = ("breed",)   # "name" inherited — DON'T repeat it

d = Dog()
d.name, d.breed = "Rex", "Husky"
# d.__dict__  →  AttributeError — fully slotted chain, no dict
```

---

### 7. Runnable memory-difference demo

```python
"""
Demonstrates __slots__ memory reduction.
Requires:  pip install pympler
"""
from pympler import asizeof

class Regular:
    def __init__(self, x, y, z): self.x, self.y, self.z = x, y, z

class Slotted:
    __slots__ = ("x", "y", "z")
    def __init__(self, x, y, z): self.x, self.y, self.z = x, y, z

N = 1_000_000
reg_objs = [Regular(i*.1, i*.2, i*.3) for i in range(N)]
slt_objs = [Slotted(i*.1, i*.2, i*.3) for i in range(N)]

sr, ss = asizeof.asizeof(reg_objs[0]), asizeof.asizeof(slt_objs[0])
print(f"Regular: {sr} bytes  Slotted: {ss} bytes  Ratio: {sr/ss:.1f}x")
print(f"Saved over {N:,} objects: {(sr-ss)*N/1024**2:.0f} MB")
```

**Typical output (CPython 3.11, 64-bit):**
```
Regular: 232 bytes  Slotted: 56 bytes  Ratio: 4.1x
Saved over 1,000,000 objects: 168 MB
```

---

### Quick-reference summary

| | Regular class | `__slots__` class |
|---|---|---|
| Per-instance `__dict__` | Yes | No (unless added back) |
| Dynamic attribute assignment | Yes | No |
| Memory per instance | ~200 B extra | None |
| Attribute access speed | Baseline | ~20–30% faster |
| Pickling (default) | Works | Needs `__getstate__`/`__setstate__` |
| Multiple inheritance | Fine | No overlapping slot names |
| `weakref` support | Yes | Only if `"__weakref__"` in `__slots__` |

**Rule of thumb**: reach for `__slots__` when you have a small, fixed-attribute object instantiated at scale, or when you want to enforce a closed attribute set. For general application code, the convenience of `__dict__` usually wins.
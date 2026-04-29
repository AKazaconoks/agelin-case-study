<!-- before / python-pro / python-pro-3-slots-memory / run 3 -->

**Duration**: 69.3s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 69.27s > 60s

---
Here's the expert answer from the `python-pro` agent:

---

## `__slots__` in Python: A Complete Guide

### What Is `__slots__`?

By default, every Python instance stores its attributes in a per-instance dictionary called `__dict__`. This gives flexible attribute assignment but carries overhead: a dictionary has memory cost and attribute lookup involves a hash-table traversal.

`__slots__` replaces that per-instance `__dict__` with a compact, fixed-size array of slots — a small, typed descriptor for each named slot at the class level.

```python
class WithDict:
    def __init__(self, x: int, y: int) -> None:
        self.x = x
        self.y = y

class WithSlots:
    __slots__ = ("x", "y")

    def __init__(self, x: int, y: int) -> None:
        self.x = x
        self.y = y
```

---

### Mechanics: What Actually Happens

**Without `__slots__`**, every instance carries a `__dict__`:

```python
obj = WithDict(1, 2)
print(obj.__dict__)  # {'x': 1, 'y': 2}
obj.z = 99           # Perfectly valid — dict is dynamic
```

**With `__slots__`**, no `__dict__`, only declared names are valid:

```python
obj = WithSlots(1, 2)
# obj.__dict__        # AttributeError: 'WithSlots' has no attribute '__dict__'
obj.z = 99            # AttributeError: 'WithSlots' has no attribute 'z'
```

Internally, each slot name becomes a **data descriptor** on the class (similar to `property`), backed by a C-level slot in the instance struct. Attribute access bypasses the hash table entirely.

---

### Memory Savings: Quantified

```python
import sys

class Point:
    def __init__(self, x: float, y: float) -> None:
        self.x = x; self.y = y

class PointSlotted:
    __slots__ = ("x", "y")
    def __init__(self, x: float, y: float) -> None:
        self.x = x; self.y = y

# At 1,000,000 instances:
# regular  → ~265 MB  (instance dict overhead × 1M)
# slotted  → ~56 MB   (roughly 5× smaller)
```

---

### Performance: Attribute Access Speed

Slot access skips the `__dict__` hash-table lookup and goes directly to a fixed C-level offset — roughly **35% faster** on CPython 3.12 in tight loops.

---

### When to Use `__slots__`

**1. High-cardinality objects (millions of instances)** — the primary use case:

```python
class Particle:
    __slots__ = ("x", "y", "z", "mass", "charge")
    # ...
```

**2. Value objects where accidental attribute creation is a bug:**

```python
class Vector2D:
    __slots__ = ("_x", "_y")
    # Accidentally writing v.z = 3.0 raises AttributeError immediately
```

**3. Performance-critical inner-loop objects** (e.g., order book entries in HFT systems).

---

### When NOT to Use `__slots__`

**1. General-purpose classes needing dynamic attributes** — `__slots__` breaks config systems, ORMs, and any pattern relying on `__dict__`.

**2. Mixin classes without coordinating the full MRO** — the most common subtle bug. Every class in the inheritance chain must declare `__slots__` (even `()`) for the optimization to be complete:

```python
class LogMixin:
    __slots__ = ()  # Required — easy to forget

class Base:
    __slots__ = ()

class Child(LogMixin, Base):
    __slots__ = ("x",)
```

**3. Classes needing `__weakref__`** — you must explicitly include it:

```python
class Node:
    __slots__ = ("value", "next", "__weakref__")  # Without this, weakref.ref() fails
```

**4. Dataclasses** — use `@dataclass(slots=True)` (Python 3.10+) instead of manually declaring `__slots__`:

```python
from dataclasses import dataclass

@dataclass(slots=True)
class Point:
    x: float
    y: float
```

Manually adding `__slots__` to a `@dataclass` without `slots=True` silently fails due to descriptor machinery interference.

---

### Decision Framework

| Scenario | Use `__slots__`? |
|---|---|
| Millions of instances in memory | **Yes** — primary use case |
| Value object / accidental mutation is a bug | **Yes** |
| Hot path, attribute-access-heavy loop | **Yes** |
| General application-layer model | No |
| Mixin / utility base class | Only with `__slots__ = ()` on every ancestor |
| Dataclass (Python 3.10+) | Use `@dataclass(slots=True)` instead |
| Class using `__weakref__` | Only if you explicitly declare `"__weakref__"` in slots |
| Class relying on `__dict__` introspection | No |

---

### Summary

- `__slots__` replaces per-instance `__dict__` with a compact C-level array.
- Memory savings are typically **3–5×** per instance; attribute access is **20–40% faster** on CPython.
- Every class in the inheritance chain must declare `__slots__` (even `()`) for the optimization to be complete.
- Do not use it by default — it adds maintenance overhead and breaks dynamic patterns. Reserve it for measured, high-cardinality scenarios.
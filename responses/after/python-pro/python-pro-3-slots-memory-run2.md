<!-- after / python-pro / python-pro-3-slots-memory / run 2 -->

**Duration**: 67.4s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 67.39s > 60s

---
## What `__slots__` Does

By default, every Python instance stores its attributes in a per-instance dictionary (`__dict__`). `__slots__` replaces that dictionary with a fixed set of slot descriptors — C-level offsets into a compact struct. The result is faster attribute access and lower memory per instance.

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
```

---

## Memory Comparison

```python
import sys
import tracemalloc

def measure(cls, n=100_000):
    tracemalloc.start()
    instances = [cls(i, i * 2) for i in range(n)]
    current, peak = tracemalloc.get_traced_memory()
    tracemalloc.stop()
    return peak / 1024 / 1024  # MB

print(f"WithDict  peak: {measure(WithDict):.1f} MB")
print(f"WithSlots peak: {measure(WithSlots):.1f} MB")
# Typical output on CPython 3.11:
# WithDict  peak: 36.4 MB
# WithSlots peak: 12.1 MB
```

The per-instance `__dict__` costs ~200 bytes on a 64-bit system before any attributes are stored. Slots eliminate it entirely.

---

## Attribute Access Speed

```python
import timeit

d = WithDict(1, 2)
s = WithSlots(1, 2)

read_dict  = timeit.timeit(lambda: d.x, number=10_000_000)
read_slots = timeit.timeit(lambda: s.x, number=10_000_000)

print(f"dict  read: {read_dict:.2f}s")
print(f"slots read: {read_slots:.2f}s")
# slots is typically 10–20% faster on attribute reads
```

---

## When TO Use `__slots__`

**1. You create millions of instances** (data records, game entities, parser nodes):

```python
class Vector3:
    __slots__ = ("x", "y", "z")

    def __init__(self, x: float, y: float, z: float) -> None:
        self.x = x
        self.y = y
        self.z = z
```

**2. You want to prevent accidental attribute creation** — slots turn a silent `obj.tyop = 1` into an `AttributeError`:

```python
v = Vector3(1.0, 2.0, 3.0)
v.typo = 99   # AttributeError: 'Vector3' object has no attribute 'typo'
```

**3. You are writing a library with a stable public API** where fixed attributes communicate intent clearly.

---

## When NOT to Use `__slots__`

**1. You need dynamic attributes at runtime:**

```python
class FlexRecord:
    # Can't use slots — attributes added dynamically from a config file
    def __init__(self, **kwargs):
        self.__dict__.update(kwargs)
```

**2. You use `__dict__`-dependent tooling** — `pickle` (protocol < 2), `copy.copy`, many ORMs, and some serialisation libraries inspect `__dict__` directly.

**3. Multiple inheritance where both parents define `__slots__`** — legal but tricky (see Gotchas).

**4. The class is not a hot-path bottleneck.** Slots add complexity for negligible gain on a class instantiated dozens of times.

---

## Gotchas

### Gotcha 1 — Forgetting `__slots__` in a subclass re-introduces `__dict__`

```python
class Base:
    __slots__ = ("x",)

class Child(Base):
    pass  # no __slots__ -> Child instances STILL have __dict__

c = Child()
c.anything = "surprise"  # works — __dict__ is back
```

Fix: declare `__slots__` on every class in the hierarchy.

### Gotcha 2 — Redefining a slot from a parent wastes memory

```python
class Parent:
    __slots__ = ("x",)

class Bad(Parent):
    __slots__ = ("x", "y")  # x is duplicated — two descriptors, one useless

class Good(Parent):
    __slots__ = ("y",)  # only add NEW attributes
```

### Gotcha 3 — `__weakref__` is opt-in

```python
class Strict:
    __slots__ = ("x",)

import weakref
weakref.ref(Strict())  # TypeError: cannot create weak reference

class WeakReferenceable:
    __slots__ = ("x", "__weakref__")  # add it explicitly
```

If you want slots AND the ability to add arbitrary attributes, include `"__dict__"` in slots:

```python
class SlotsWithEscape:
    __slots__ = ("x", "y", "__dict__")
```

### Gotcha 4 — `dataclasses` need an explicit flag (Python 3.10+)

```python
from dataclasses import dataclass

@dataclass(slots=True)   # generates __slots__ automatically
class Point:
    x: float
    y: float
```

### Gotcha 5 — `namedtuple` already uses slots

```python
from collections import namedtuple
Point = namedtuple("Point", ["x", "y"])
# __slots__ = () on the generated class — memory benefit is free
```

---

## Quick Decision Guide

| Situation | Use slots? |
|---|---|
| Millions of short-lived instances | Yes |
| Stable, known attribute set | Yes |
| Want to catch attribute typos | Yes |
| Dynamic attributes / `**kwargs` patterns | No |
| Complex multiple inheritance | No |
| Simple script / small instance count | No |
| `@dataclass` on Python 3.10+ | Use `slots=True` |
| `namedtuple` / `typing.NamedTuple` | Already done for you |

---

**Design notes:**
- The memory saving comes almost entirely from eliminating `__dict__` (~200 bytes per instance on CPython 3.11). Each slot descriptor adds only one pointer-sized offset.
- Slot descriptors are `member_descriptor` objects on the *class*, not the instance — so the overhead is per-class, not per-instance.
- `__slots__` is evaluated at class-creation time; you cannot add or remove slots after the class is defined.
- On PyPy the JIT already eliminates most `__dict__` overhead, so slots give smaller gains there than on CPython.
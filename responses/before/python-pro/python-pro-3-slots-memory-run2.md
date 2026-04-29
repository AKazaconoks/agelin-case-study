<!-- before / python-pro / python-pro-3-slots-memory / run 2 -->

**Duration**: 73.9s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 73.92s > 60s

---
## `__slots__` in Python: A Complete Guide

### What is `__slots__`?

By default, every Python instance stores its attributes in a per-instance dictionary called `__dict__`. `__slots__` is a class-level declaration that **replaces this dictionary with a fixed, compact descriptor-based structure**, explicitly listing all attributes an instance is permitted to have.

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

### Why Does It Exist?

`__slots__` solves two distinct problems:

1. **Memory overhead** — `dict` objects carry significant overhead. For classes with a small, known set of attributes, the per-instance `__dict__` wastes memory at scale (millions of instances).
2. **Attribute-access speed** — Slot descriptors use direct C-level offsets into the object's memory layout, bypassing the full dictionary lookup chain.

---

### Concrete Memory Comparison

```python
import sys

class Point:
    def __init__(self, x: float, y: float) -> None:
        self.x = x
        self.y = y

class PointSlots:
    __slots__ = ("x", "y")

    def __init__(self, x: float, y: float) -> None:
        self.x = x
        self.y = y

p_dict  = Point(1.0, 2.0)
p_slots = PointSlots(1.0, 2.0)

print(sys.getsizeof(p_dict))         # ~48 bytes (object shell only; dict is extra)
print(sys.getsizeof(p_dict.__dict__)) # ~184–232 bytes additional
print(sys.getsizeof(p_slots))        # ~56 bytes (all-in, no separate dict)
print(hasattr(p_slots, "__dict__"))  # False
```

At 1 million instances, this typically yields a **4–5x memory reduction** (e.g., ~265 MB → ~56 MB).

---

### How Slots Work Internally

When Python sees `__slots__`, it creates **data descriptors** on the *class* object for each named attribute, storing values at a fixed byte offset within the instance's raw memory — the same mechanism used by C extension types.

```python
class Foo:
    __slots__ = ("bar",)

print(type(Foo.__dict__["bar"]))  # <class 'member_descriptor'>

f = Foo()
f.bar = 42
f.baz = 99  # AttributeError: 'Foo' object has no attribute 'baz'
```

---

### When TO Use `__slots__`

**1. Large numbers of instances** — The primary use case. Value objects, tree nodes, ORM rows — anything you create by the hundreds of thousands.

```python
class TreeNode:
    __slots__ = ("value", "left", "right")

    def __init__(self, value: int) -> None:
        self.value = value
        self.left: "TreeNode | None" = None
        self.right: "TreeNode | None" = None
```

**2. Performance-critical inner loops** — Slot access is ~20% faster than `__dict__` lookup in tight loops.

**3. Typo protection on value objects** — Prevents accidental attribute creation from silent typos:

```python
class Currency:
    __slots__ = ("amount", "code")

c = Currency()
c.ammount = 10.0  # AttributeError — typo caught immediately
```

**4. Python 3.10+ dataclasses** — The idiomatic modern approach:

```python
from dataclasses import dataclass

@dataclass(slots=True)
class Vector:
    x: float
    y: float
    z: float

print(hasattr(Vector(1, 2, 3), "__dict__"))  # False
```

---

### When NOT to Use `__slots__`

**1. Dynamic attribute assignment** — Slots completely remove `__dict__`. Any code setting arbitrary attributes will raise `AttributeError`. (You can add `"__dict__"` to `__slots__` as a hybrid, but this negates most memory benefits.)

**2. Base classes without `__slots__`** — If *any* base class has a `__dict__`, the subclass inherits it and gets **no memory savings** even with its own `__slots__`:

```python
class Base:   # No __slots__ — has __dict__
    pass

class Child(Base):
    __slots__ = ("x",)  # Slots created, but __dict__ still inherited

print(hasattr(Child(), "__dict__"))  # True — no savings
```

**3. Complex multiple inheritance** — Conflicting slot layouts across the MRO can cause `TypeError`; use with caution.

**4. Framework integration** — ORMs, serialization libraries, and metaclass-heavy tools often rely on `__dict__` introspection. Slots can silently break these.

**5. Weak reference support** — Lost by default; restore with `"__weakref__"` in slots:
```python
class Managed:
    __slots__ = ("data", "__weakref__")
```

---

### Inheritance: The Critical Rule

Each class should declare **only the slots it introduces**, never re-declare parent slots:

```python
class Animal:
    __slots__ = ("name", "age")

class Dog(Animal):
    __slots__ = ("breed",)  # Only new attributes here — not name/age again

d = Dog()
print(hasattr(d, "__dict__"))  # False — full savings preserved
```

---

### Summary Decision Table

| Scenario | Use `__slots__`? |
|---|---|
| Millions of instances (nodes, records, events) | **Yes** |
| Hot loop with frequent attribute access | **Yes** |
| Fixed attribute set, want typo protection | **Yes** |
| `@dataclass` on Python 3.10+ | **Use `slots=True`** |
| Dynamic attribute assignment needed | **No** |
| Framework relying on `__dict__` introspection | **No** |
| Complex multiple inheritance | **Caution** |
| Handful of instances (configs, singletons) | **No** |
| Need `weakref` support | **Yes, but add `"__weakref__"`** |

---

**Key takeaway:** `__slots__` trades flexibility for memory efficiency and speed. The benefit is significant only at scale or in tight loops. For new Python 3.10+ code, prefer `@dataclass(slots=True)` — same performance, less boilerplate.
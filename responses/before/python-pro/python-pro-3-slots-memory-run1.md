<!-- before / python-pro / python-pro-3-slots-memory / run 1 -->

**Duration**: 88.2s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 88.21s > 60s

---
## `__slots__` in Python: Purpose, Mechanics, Tradeoffs, and Practical Guidance

---

### The Core Problem `__slots__` Solves

By default, every Python instance stores its attributes in a per-instance dictionary called `__dict__`. This is flexible — you can add arbitrary attributes at any time — but it carries overhead: a `dict` object is allocated for every single instance, regardless of whether you ever use that flexibility.

```python
class Point:
    def __init__(self, x: float, y: float) -> None:
        self.x = x
        self.y = y

p = Point(1.0, 2.0)
print(p.__dict__)  # {'x': 1.0, 'y': 2.0}
```

When you create millions of these objects, that per-instance dict becomes a significant source of both memory consumption and attribute-lookup overhead.

`__slots__` is the mechanism Python provides to opt out of the per-instance `__dict__` in favour of a fixed, compact C-level descriptor array.

---

### How `__slots__` Works

```python
class Point:
    __slots__ = ("x", "y")

    def __init__(self, x: float, y: float) -> None:
        self.x = x
        self.y = y

p = Point(1.0, 2.0)
# p.__dict__  # AttributeError: 'Point' object has no attribute '__dict__'
print(p.x)    # 1.0
```

When the class body is evaluated, Python sees `__slots__` and:

1. Does **not** create a `__dict__` descriptor on the class.
2. Creates a **slot descriptor** (`member_descriptor` at the C level) for each name listed.
3. Stores slot values directly in the object's fixed-size memory block rather than in a hash-map.

Attribute access through a slot goes through Python's descriptor protocol, but the underlying read/write is a direct C struct field offset — far cheaper than a dictionary lookup.

---

### Memory Impact: A Concrete Measurement

```python
import sys
from pympler import asizeof  # pip install pympler

class WithDict:
    def __init__(self, x: float, y: float) -> None:
        self.x = x
        self.y = y

class WithSlots:
    __slots__ = ("x", "y")

    def __init__(self, x: float, y: float) -> None:
        self.x = x
        self.y = y

d = WithDict(1.0, 2.0)
s = WithSlots(1.0, 2.0)

print(asizeof.asizeof(d))  # e.g. 296 (includes __dict__ overhead)
print(asizeof.asizeof(s))  # e.g. 64  (~4-5x smaller)
```

A typical Python instance dictionary alone occupies 200–300 bytes. With `__slots__` you eliminate that entirely, keeping only the object header plus one pointer per slot. For a class with two float attributes you can expect **3–5x memory reduction** per instance. At one million instances that is easily 200 MB saved.

---

### Performance Impact

Slot access is modestly faster than `__dict__` access because it bypasses the hash-map and goes directly to a fixed offset:

```python
import timeit

class WithDict:
    def __init__(self) -> None:
        self.value = 42

class WithSlots:
    __slots__ = ("value",)

    def __init__(self) -> None:
        self.value = 42

d = WithDict()
s = WithSlots()

dict_time  = timeit.timeit(lambda: d.value, number=10_000_000)
slots_time = timeit.timeit(lambda: s.value, number=10_000_000)

print(f"dict:  {dict_time:.3f}s")   # e.g. 0.412s
print(f"slots: {slots_time:.3f}s")  # e.g. 0.314s (~25% faster)
```

The speedup is real but modest (10–30%). Memory reduction is almost always the primary motivation.

---

### Important Mechanics and Gotchas

**1. Slots are not inherited automatically.**

If a subclass does not define its own `__slots__`, it gets a `__dict__` again, wiping out the savings:

```python
class Base:
    __slots__ = ("x",)

class Child(Base):
    pass  # No __slots__ — Child instances have __dict__ again!

c = Child()
c.unexpected = "this works, defeating the point"
```

To maintain the benefit throughout a hierarchy, every class in the chain must declare `__slots__` (listing only *new* attributes):

```python
class Base:
    __slots__ = ("x",)

class Child(Base):
    __slots__ = ("y",)  # Only declare NEW attributes; x is inherited

c = Child()
c.x = 1
c.y = 2
# c.unexpected = "error"  # AttributeError
```

**2. Duplicate slot names cause a shadowing problem.**

Redeclaring a slot name from a parent class creates a second, unreachable descriptor — Python will emit a `DeprecationWarning`:

```python
class Base:
    __slots__ = ("x",)

class Child(Base):
    __slots__ = ("x",)  # DeprecationWarning: conflicts with Base
```

**3. You lose the ability to add arbitrary attributes at runtime.**

```python
class Rigid:
    __slots__ = ("x", "y")

r = Rigid()
r.z = 99  # AttributeError: 'Rigid' object has no attribute 'z'
```

If you need occasional dynamic attributes alongside slots, explicitly include `"__dict__"` in `__slots__`. You keep fixed-slot efficiency for declared attributes while regaining the escape hatch:

```python
class Mixed:
    __slots__ = ("x", "y", "__dict__")

m = Mixed()
m.x = 1           # slot
m.extra = "yes"   # goes into __dict__
```

**4. Weak references require an explicit slot.**

Objects with `__slots__` cannot be weakly referenced unless you include `"__weakref__"`:

```python
import weakref

class WithWeakRef:
    __slots__ = ("x", "__weakref__")

obj = WithWeakRef()
ref = weakref.ref(obj)  # works fine
```

**5. Pickling may need `__getstate__`/`__setstate__`.**

The default pickle machinery relies on `__dict__`. With slots you often need to help it:

```python
class Slotted:
    __slots__ = ("x", "y")

    def __init__(self, x: int, y: int) -> None:
        self.x = x
        self.y = y

    def __getstate__(self) -> dict:
        return {"x": self.x, "y": self.y}

    def __setstate__(self, state: dict) -> None:
        self.x = state["x"]
        self.y = state["y"]
```

**6. Multiple inheritance with slots requires care.**

If two base classes both define non-empty `__slots__`, you can inherit from both only if at most one of them has non-empty slots — otherwise Python raises a `TypeError`. When it works, the child simply declares its own new slots:

```python
class A:
    __slots__ = ("a",)

class B:
    __slots__ = ("b",)

class C(A, B):
    __slots__ = ()  # Fine — inherits slots from both A and B
```

---

### When to Use `__slots__`

Use `__slots__` when **all** of the following are true:

- You are creating **large numbers** of instances (thousands to millions).
- The **attribute set is fixed and known at design time**.
- **Memory efficiency or attribute access speed** is a measurable concern.

Classic examples: numerical value objects (`Vector`, `Color`, `Coordinate`), ORM row objects, network packet structures, nodes in large graphs/trees, entities in a game loop.

---

### When NOT to Use `__slots__`

- **You do not have a performance or memory problem.** Measure first; don't optimise speculatively.
- **The class is a mixin or base class in an open hierarchy.** Forcing `__slots__` discipline on downstream consumers is an API burden.
- **You use frameworks that rely on `__dict__`** (certain ORMs, serialisers, DI containers, mock libraries can monkey-patch `__dict__` directly).
- **You need fully dynamic attributes** where attribute names are computed at runtime.

---

### Modern Alternative: `dataclasses` with `slots=True` (Python 3.10+)

Since Python 3.10 you can get slot-based memory efficiency with zero boilerplate:

```python
from dataclasses import dataclass

@dataclass(slots=True, frozen=True)
class Point:
    x: float
    y: float

p = Point(1.0, 2.0)
# p.__dict__  # AttributeError — slots active
# p.x = 9    # FrozenInstanceError — frozen active
```

This is the recommended pattern for new data-centric classes. The decorator rebuilds the class with `__slots__` automatically so you don't have to maintain the tuple manually.

---

### Summary

| Concern | Default (`__dict__`) | `__slots__` |
|---|---|---|
| Memory per instance | High (~200-300 B for dict alone) | Low (header + slot pointers) |
| Attribute read speed | Baseline | ~10–30% faster |
| Dynamic attributes | Yes, freely | No (unless `"__dict__"` in slots) |
| Weak references | Yes | Only if `"__weakref__"` in slots |
| Pickle compatibility | Automatic | Requires `__getstate__`/`__setstate__` |
| Multiple inheritance | Unrestricted | Requires discipline |
| Recommended for | General purpose | High-count value/data objects |

**Bottom line:** `__slots__` is a targeted optimisation, not a best-practice default. Profile first. If instance memory or attribute-access time is a confirmed bottleneck, and your attribute set is fixed, `__slots__` delivers real and substantial benefit with well-understood tradeoffs. For new code on Python 3.10+, prefer `@dataclass(slots=True)` — it is expressive, safe, and maintenance-friendly.
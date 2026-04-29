<!-- after / python-pro / python-pro-2-yield-generator / run 1 -->

**Duration**: 75.0s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 75.03s > 60s

---
## What `yield` Does in Python: A Complete Explanation

---

### 1. `yield` vs `return`: The Core Difference

When Python encounters `yield` inside a function, that function becomes a **generator function**. The difference from `return` is fundamental:

- `return` terminates the function and hands back one value to the caller. The function's local state is gone.
- `yield` **suspends** the function, hands back one value to the caller, and **preserves the entire local state** (local variables, the instruction pointer, the call stack frame). The function can be resumed from exactly where it left off.

```python
def regular():
    return 1
    return 2  # unreachable — never executes

def gen():
    yield 1
    yield 2  # executes on the next resume
```

---

### 2. What a Generator Function Returns

Calling a generator function **does not execute any of its body**. It returns a **generator object** immediately.

```python
def simple_gen():
    print("start")
    yield 10
    print("middle")
    yield 20
    print("end")

g = simple_gen()   # nothing prints yet
print(type(g))     # <class 'generator'>
```

The body runs only when you drive the generator forward — by calling `next()` on it or iterating with a `for` loop.

```python
val = next(g)   # prints "start", then suspends; val == 10
val = next(g)   # prints "middle", then suspends; val == 20
next(g)         # prints "end", then raises StopIteration
```

---

### 3. The Iterator Protocol

Python's `for` loop (and anything else that iterates — `list()`, `extend()`, `zip()`, etc.) relies on two dunder methods:

- `__iter__()` — returns the iterator object itself.
- `__next__()` — advances and returns the next value; raises `StopIteration` when exhausted.

Generator objects implement both automatically. The flow for each `next()` call:

1. Resume from where it last suspended (or from the top on the first call).
2. Run forward until the next `yield` expression.
3. Hand the yielded value back to the caller.
4. Suspend and wait.

If the body reaches its end (or an explicit `return`) with no further `yield`, `StopIteration` is raised.

---

### 4. Step-by-Step Walkthrough of the Example

**`_get_child_candidates` called — what actually happens:**

**Step 1** — `candidates = [self]`: search starts with the root node in a plain list.

**Step 2** — `node = candidates.pop()`: last node is popped.

**Step 3** — `node._get_child_candidates(...)` is called: because the function contains `yield`, **no body code runs yet**. A generator object is returned immediately.

**Step 4** — `candidates.extend(generator_object)`: `list.extend()` accepts any iterable. It calls `__next__()` on the generator repeatedly:
- First `next()`: body runs from the top. If the left-child condition is true, yields `self._leftchild` and suspends — that child is appended to `candidates`.
- Second `next()`: resumes after the first `yield`. Right-child condition is checked. If true, yields `self._rightchild` — appended.
- Third `next()`: body reaches its end. `StopIteration` is raised. `extend` catches it and stops. The generator is exhausted and discarded.

**Step 5** — the `while` loop repeats with the newly discovered children.

Each call to `_get_child_candidates` creates a **fresh, independent generator object** with its own suspended state. The tree is traversed naturally without ever building an intermediate list of children.

---

### 5. Memory Advantage: Generators vs Lists

```python
import sys

def squares_list(n):
    return [i * i for i in range(n)]      # all N integers allocated upfront

def squares_gen(n):
    for i in range(n):
        yield i * i                        # one value at a time

lst = squares_list(1_000_000)
gen = squares_gen(1_000_000)

print(sys.getsizeof(lst))  # ~8 MB
print(sys.getsizeof(gen))  # ~200 bytes
```

The generator pays only for the current frame — the remaining values are never computed until asked for.

---

### 6. Additional Practical Patterns

**Pipeline — no intermediate lists:**
```python
def read_lines(path):
    with open(path) as f:
        for line in f:
            yield line.rstrip("\n")

def non_empty(lines):
    for line in lines:
        if line:
            yield line

# No file is fully loaded into memory at any stage:
for line in non_empty(read_lines("/some/large/file.txt")):
    print(line)
```

**Infinite sequences:**
```python
def fibonacci():
    a, b = 0, 1
    while True:
        yield a
        a, b = b, a + b

from itertools import islice
print(list(islice(fibonacci(), 10)))
# [0, 1, 1, 2, 3, 5, 8, 13, 21, 34]
```

**`yield from` (Python 3.3+) — delegating to a sub-generator:**
```python
def chain(*iterables):
    for it in iterables:
        yield from it   # equivalent to: for item in it: yield item

print(list(chain([1, 2], [3, 4], [5])))  # [1, 2, 3, 4, 5]
```

---

### Summary Table

| Feature | `return` (regular function) | `yield` (generator function) |
|---|---|---|
| Calling the function | Executes body immediately | Returns a generator object; body not yet run |
| Value delivery | One value, then done | One value per `next()`, paused between each |
| Local state | Destroyed on exit | Preserved across suspensions |
| Memory for N items | Allocates all N upfront | O(1) — only current frame |
| Signals completion | `return` / end of body | End of body raises `StopIteration` |

**The key mental model:** a generator function is a *recipe* for producing a sequence, not the sequence itself. Calling it gives you an object that executes the recipe one step at a time, on demand.
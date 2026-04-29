<!-- before / python-pro / python-pro-2-yield-generator / run 2 -->

**Duration**: 73.9s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 73.92s > 60s

---
# Understanding Python's `yield` Keyword and Generators

## 1. What `yield` Does: Turning a Function into a Generator

When Python encounters a `yield` statement inside a function body, it fundamentally changes the nature of that function — it becomes a **generator function**. Calling it does **not** execute the body. Instead, it immediately returns a **generator object**.

```python
def regular_function():
    return 42

def generator_function():
    yield 42

print(regular_function())     # 42  — executes immediately
print(generator_function())   # <generator object at 0x...>  — body NOT run yet
```

The generator object is a **lazy iterator**: it produces values one at a time, on demand, preserving all local state (variables, instruction pointer) between yields.

---

## 2. The Generator Protocol: `__iter__` and `__next__`

Generators implement Python's **iterator protocol**:

| Method | What it does |
|---|---|
| `__iter__()` | Returns `self` — the generator is its own iterator |
| `__next__()` | Resumes execution until the next `yield`, returns that value, then freezes |

When there are no more `yield` statements to reach, `__next__` raises `StopIteration`, signalling exhaustion to any consumer (`for` loops, `list()`, `extend()`, etc.).

```python
def countdown(n: int):
    while n > 0:
        yield n
        n -= 1

gen = countdown(3)
print(next(gen))  # 3  — runs until first yield, freezes
print(next(gen))  # 2  — resumes, freezes again
print(next(gen))  # 1  — resumes, freezes again
print(next(gen))  # raises StopIteration
```

---

## 3. Step-by-Step Walkthrough of Your Code

```python
def _get_child_candidates(self, distance, min_dist, max_dist):
    if self._leftchild and distance - max_dist < self._median:
        yield self._leftchild
    if self._rightchild and distance + max_dist >= self._median:
        yield self._rightchild
```

**When `node._get_child_candidates(...)` is called** — nothing in the body executes. The `if` conditions are not evaluated. A generator object is returned instantly.

**Now trace the caller:**

```python
result, candidates = [], [self]       # (A) start with root node
while candidates:                     # (B) loop until empty
    node = candidates.pop()           # (C) get next node to explore
    distance = node._get_dist(obj)    # (D) compute distance
    if distance <= max_dist and distance >= min_dist:
        result.extend(node._values)   # (E) collect matching values
    candidates.extend(                # (F) add child nodes to explore
        node._get_child_candidates(distance, min_dist, max_dist)
    )
```

Step **(F)** is the key: `list.extend()` accepts **any iterable**, including a generator. It internally calls `next()` repeatedly until `StopIteration`, driving the generator to completion on that single line.

---

## 4. How `candidates.extend()` Interacts with the Generator

`extend(gen)` is equivalent to:

```python
for item in gen:
    candidates.append(item)
```

For a node where both conditions are satisfied, the trace looks like:

```
extend() calls next(gen)
  → body starts, evaluates left-child condition → True
  → yields self._leftchild, freezes
  → extend() appends leftchild to candidates

extend() calls next(gen)
  → resumes, evaluates right-child condition → True
  → yields self._rightchild, freezes
  → extend() appends rightchild to candidates

extend() calls next(gen)
  → resumes, no more statements → function returns implicitly
  → StopIteration raised → extend() stops, generator discarded
```

A **fresh generator** is created for every node popped from `candidates`. Each lives only for the duration of its `extend()` call.

---

## 5. When Does the Generator Stop?

A generator raises `StopIteration` when:

1. The function body runs out of `yield` statements (reaches the end or a bare `return`)
2. An explicit `return <value>` is hit
3. An unhandled exception propagates out

In `_get_child_candidates`, each generator yields at most **2 values** (left child, right child) then stops. The `while` loop terminates when `candidates` drains to empty — i.e., when no node yields any further children.

---

## 6. A Simple Standalone Example

```python
from typing import Generator

def even_numbers(limit: int) -> Generator[int, None, None]:
    n = 0
    while n < limit:
        yield n
        n += 2

# for loop — most common, calls next() internally
for num in even_numbers(10):
    print(num)  # 0, 2, 4, 6, 8

# extend — directly analogous to the code in the question
collected: list[int] = []
collected.extend(even_numbers(10))
print(collected)  # [0, 2, 4, 6, 8]

# lazy — values 4, 6, 8 not yet computed here
gen = even_numbers(10)
print(next(gen))  # 0
print(next(gen))  # 2
```

---

## 7. Generators vs. Returning a List

```python
# List version
def get_children_list(self, distance, min_dist, max_dist) -> list:
    result = []
    if self._leftchild and distance - max_dist < self._median:
        result.append(self._leftchild)
    if self._rightchild and distance + max_dist >= self._median:
        result.append(self._rightchild)
    return result

# Generator version (original)
def _get_child_candidates(self, distance, min_dist, max_dist):
    if self._leftchild and distance - max_dist < self._median:
        yield self._leftchild
    if self._rightchild and distance + max_dist >= self._median:
        yield self._rightchild
```

| Concern | Return a list | Use a generator |
|---|---|---|
| **Memory** | All values materialised at once | One value in memory at a time |
| **Latency** | Consumer waits for full sequence | Consumer gets first value immediately |
| **Pipeline composition** | Needs intermediate lists | Chain generators without copies |
| **Re-usability** | Can iterate multiple times | Single-use — exhausted once, gone |
| **Infinite sequences** | Impossible | Natural (`itertools.count`, etc.) |

**Prefer generators** when the sequence is large, you need streaming/pipeline processing, or early termination is likely.

**Prefer a list** when you need random access, multiple passes, `len()`, or the audience is unfamiliar with lazy evaluation.

---

## Summary

- `yield` makes `_get_child_candidates` a generator factory. The body does **not** run on call — only when consumed.
- `candidates.extend(...)` drives each fresh generator to exhaustion, appending 0, 1, or 2 children per node.
- The `while` loop terminates naturally when `candidates` empties — no explicit stop condition needed.
- Generators are Python's idiomatic tool for lazy, memory-efficient iteration, and underpin `itertools`, async I/O, and data pipeline libraries.
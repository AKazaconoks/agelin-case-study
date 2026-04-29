<!-- after / python-pro / python-pro-2-yield-generator / run 3 -->

**Duration**: 75.2s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 75.21s > 60s

---
## What does `yield` do in Python?

### The short answer

When Python sees `yield` inside a function, that function becomes a **generator function**. Calling it does not execute the body at all — it returns a **generator object**. The body runs lazily, piece by piece, each time the caller asks for the next value.

---

### 1. `yield` vs `return`

| | `return` | `yield` |
|---|---|---|
| Execution | Runs the body, hands back one value, then the frame is gone | Suspends the frame at that line, hands back one value, resumes from exactly that line next time |
| Call result | The value itself | A generator object (an iterator) |
| Can appear multiple times | Meaningless after the first | Every `yield` is a separate pause point |

```python
def normal():
    return 1
    return 2   # never reached

def gen():
    yield 1
    yield 2    # reached on the second next() call
```

---

### 2. What is a generator object?

A generator object implements the **iterator protocol**: it has `__iter__` and `__next__` methods. You get one back the moment you call a generator function:

```python
g = gen()   # body has NOT run yet
type(g)     # <class 'generator'>
```

Nothing inside `gen()` executes until you ask for a value.

---

### 3. How lazy evaluation and state suspension work

Each call to `next()` on the generator:

1. Resumes execution from where it was last suspended (or from the top on the first call).
2. Runs forward until it hits the next `yield` expression.
3. Suspends again, handing the yielded value back to the caller.
4. When the function body falls off the end (or hits a bare `return`), Python raises `StopIteration` automatically.

```python
def countdown():
    print("start")
    yield 3
    print("after 3")
    yield 2
    print("after 2")
    yield 1
    print("done")

g = countdown()
next(g)   # prints "start",   returns 3
next(g)   # prints "after 3", returns 2
next(g)   # prints "after 2", returns 1
next(g)   # prints "done",    raises StopIteration
```

The local variables and the instruction pointer are **frozen between calls** — the generator remembers exactly where it stopped.

---

### 4. Walking through the specific code

```python
def _get_child_candidates(self, distance, min_dist, max_dist):
    if self._leftchild and distance - max_dist < self._median:
        yield self._leftchild          # pause point A
    if self._rightchild and distance + max_dist >= self._median:
        yield self._rightchild         # pause point B
```

**Calling the method does not run this body.** It returns a generator object immediately.

```python
candidates.extend(node._get_child_candidates(distance, min_dist, max_dist))
```

`list.extend` accepts any iterable, so it calls `next()` on that generator repeatedly until `StopIteration`. Step by step:

1. `_get_child_candidates(...)` is called — a generator object `g` is created, body not yet run.
2. `extend` calls `next(g)`:
   - The body starts. The first `if` is evaluated.
   - If true, `yield self._leftchild` hands the left child to `extend` and the frame **pauses**.
   - If false, execution continues to the second `if`.
3. `extend` calls `next(g)` again:
   - Execution resumes after the first `yield` (or at the second `if` if the first branch was skipped).
   - If the second `if` is true, `yield self._rightchild` hands the right child to `extend`.
4. `extend` calls `next(g)` one more time:
   - Execution falls off the end of the function body.
   - Python raises `StopIteration`. `extend` stops.

So `_get_child_candidates` yields **zero, one, or two** children per call — it never builds an intermediate list. The outer `while candidates:` loop terminates when no node yields further children.

---

### 5. When does a generator stop?

A generator raises `StopIteration` when:

- The function body reaches its end naturally.
- A bare `return` statement is executed (since Python 3.3, `return value` sets `StopIteration.value`, but `for`/`extend` don't expose it).

`for` loops and builtins like `list()`, `extend()`, `sum()` catch `StopIteration` internally — you never handle it yourself in normal usage.

---

### 6. Why generators? Memory and composability

With a plain list you materialise every element before processing any of them. That's fine for two items, but for millions of database rows or lines from a 10 GB log file, a generator produces each item on demand — memory usage stays flat regardless of the total count.

Additional benefits:

- **Pipelines**: generators chain without intermediate lists.
- **Infinite sequences**: a `yield` inside `while True:` is perfectly valid — no caller is forced to consume all values.
- **Clean separation**: the logic for *what to yield* lives in one place; the decision of *how many to consume* lives in the caller.

---

### 7. Minimal runnable example

```python
def squares_up_to(n):
    i = 0
    while i < n:
        yield i * i
        i += 1

gen = squares_up_to(5)   # body has NOT run yet

print(next(gen))   # 0
print(next(gen))   # 1
print(next(gen))   # 4

for val in squares_up_to(5):
    print(val)
# 0 1 4 9 16

print(list(squares_up_to(5)))   # [0, 1, 4, 9, 16]
```

---

### Summary

- A function with `yield` is a **generator function**; calling it returns a **generator object**, not a result.
- Each `next()` call runs the body forward to the next `yield`, suspending all local state in between.
- `StopIteration` is raised automatically when the body ends.
- In the example code, `_get_child_candidates` can yield 0, 1, or 2 children; `extend` consumes them lazily; the `while` loop terminates when no node produces further candidates.
- The core payoff is **lazy, on-demand evaluation** — compute and store only what you actually need.
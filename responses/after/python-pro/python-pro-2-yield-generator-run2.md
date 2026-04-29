<!-- after / python-pro / python-pro-2-yield-generator / run 2 -->

**Duration**: 81.8s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 81.85s > 60s

---
## What does `yield` do in Python?

### The short answer

`yield` turns a function into a **generator function**. Instead of computing all results at once and returning them in a list, a generator function produces values one at a time, pausing between each one and resuming exactly where it left off when the next value is requested.

---

### 1. What `yield` does — conceptually and mechanically

When Python sees `yield` inside a function body, it does not execute the function normally. Calling the function **returns a generator object immediately** — no code inside the function runs yet.

The generator object is an iterator. Each time you ask it for the next value (via `next()`, a `for` loop, or `list()`), it runs the function body until it hits a `yield` statement, hands that value to the caller, and then **freezes** — suspending execution at that exact line, preserving all local variables and the instruction pointer. The next call to `next()` thaws it and continues from the line after the `yield`.

```python
def simple_gen():
    print("about to yield 1")
    yield 1
    print("about to yield 2")
    yield 2
    print("function body is done")

g = simple_gen()        # nothing prints yet; no code has run
print(next(g))          # prints "about to yield 1", then prints 1
print(next(g))          # prints "about to yield 2", then prints 2
# next(g) here would raise StopIteration
```

Output:
```
about to yield 1
1
about to yield 2
2
```

---

### 2. What does calling `_get_child_candidates(...)` return?

It returns a **generator object** — not a list, not a single element, not `None`. The function body has not run at all yet. Nothing is evaluated until you iterate over the generator.

Depending on the conditions, this generator will produce zero, one, or two items total. The caller never has to know which case applies — it just iterates until the generator is exhausted.

---

### 3. Execution flow through a generator function

```python
def countdown(n):
    print(f"starting at {n}")
    while n > 0:
        yield n          # <-- pause here, hand n to caller
        n -= 1           # <-- resume here on the next next()
    print("done")

gen = countdown(3)

v = next(gen)   # runs until first yield: prints "starting at 3", returns 3
print(v)        # 3

v = next(gen)   # resumes after yield, decrements n, loops, yields 2
print(v)        # 2

v = next(gen)   # same, yields 1
print(v)        # 1

# next(gen) now: n becomes 0, while exits, prints "done", raises StopIteration
```

Key insight: the frame (local variables, current line) is kept alive between `next()` calls. `n -= 1` runs correctly on resume because `n` is still there, still equal to whatever it was when execution froze.

---

### 4. When do subsequent iterations stop?

A generator stops (raises `StopIteration`) when one of these happens:

- The function body reaches the end with no more `yield` statements.
- The function executes a `return` statement.

`for` loops, `list()`, and `extend()` all catch `StopIteration` automatically and stop consuming the generator.

```python
def maybe_yield(flag):
    if flag:
        yield "only if flag is True"
    # if flag is False, function ends immediately => StopIteration right away

list(maybe_yield(True))   # ["only if flag is True"]
list(maybe_yield(False))  # []
```

This mirrors `_get_child_candidates` exactly: each `if` branch may or may not `yield`, so the generator produces 0, 1, or 2 children and then stops.

---

### 5. How does `candidates.extend(...)` work with a generator?

`list.extend(iterable)` accepts **any iterable** — a list, a tuple, a set, or a generator. It calls `next()` on the iterable repeatedly until `StopIteration`, appending each value. So:

```python
candidates.extend(node._get_child_candidates(distance, min_dist, max_dist))
```

is functionally equivalent to:

```python
for child in node._get_child_candidates(distance, min_dist, max_dist):
    candidates.append(child)
```

but without materializing an intermediate list.

---

### 6. Step-by-step standalone examples

**Generator vs list, side by side:**

```python
# List version: computes everything immediately
def squares_list(n):
    result = []
    for i in range(n):
        result.append(i * i)
    return result

# Generator version: computes one value at a time
def squares_gen(n):
    for i in range(n):
        yield i * i

print(squares_list(5))          # [0, 1, 4, 9, 16] — a real list object
print(squares_gen(5))           # <generator object squares_gen at 0x...>
print(list(squares_gen(5)))     # [0, 1, 4, 9, 16] — same values, forced out
```

**Manually stepping through a generator:**

```python
def letters():
    yield "a"
    yield "b"
    yield "c"

g = letters()
print(next(g))   # a
print(next(g))   # b
print(next(g))   # c
try:
    next(g)
except StopIteration:
    print("generator exhausted")
```

**A generator is a one-shot object:**

```python
def one_two_three():
    yield 1
    yield 2
    yield 3

g = one_two_three()
print(list(g))   # [1, 2, 3]
print(list(g))   # [] — already exhausted; can't rewind

# Each call to the function produces a FRESH generator
print(list(one_two_three()))   # [1, 2, 3] again
```

---

### Connecting back to your original code

```python
# _get_child_candidates is a generator function.
# Calling it returns a generator; the body has not run yet.

gen = node._get_child_candidates(distance, min_dist, max_dist)

# candidates.extend(gen) iterates the generator:
#   - If neither if-branch is true  => 0 items added to candidates
#   - If only left branch is true   => 1 item  added
#   - If both branches are true     => 2 items added
#
# The while loop keeps popping nodes and extending candidates
# until no more children pass the condition — i.e., the tree is
# fully pruned by the distance check.
```

The generator approach is clean and idiomatic: the function expresses "which children qualify" as a simple pair of `if` checks with `yield`, and the caller (`extend`) consumes however many results appear without needing a special sentinel value or an allocated intermediate list per node.

---

### Summary table

| Question | Answer |
|---|---|
| What does calling a generator function return? | A generator object (iterator); no code runs yet |
| When does code inside the function run? | On each `next()` call, up to the next `yield` |
| What does `yield expr` do? | Suspends the frame, sends `expr` to the caller |
| When does it stop? | When the function body ends or hits `return` |
| Does `extend()` work with generators? | Yes — `extend` accepts any iterable |
| Can you iterate a generator twice? | No — it is one-shot; call the function again for a fresh one |
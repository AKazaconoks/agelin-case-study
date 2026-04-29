<!-- before / python-pro / python-pro-2-yield-generator / run 1 -->

**Duration**: 61.3s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 61.27s > 60s

---
## Understanding `yield` and Generator Functions in Python

### The Short Answer

When Python encounters `yield` inside a function, that function becomes a **generator function**. Calling it does not execute the function body at all — it returns a **generator object**. The body only runs incrementally, pausing at each `yield` to produce one value at a time, resuming only when the next value is requested.

---

### `return` vs `yield`

A regular function computes a result, returns it, and its local state is gone.

```python
def get_children_list(node):
    result = []
    if node.left:
        result.append(node.left)
    if node.right:
        result.append(node.right)
    return result  # Builds entire list in memory, then returns it
```

A generator function uses `yield` to produce values one at a time, suspending execution between each one:

```python
def get_children_gen(node):
    if node.left:
        yield node.left   # Pause here, hand value to caller
    if node.right:
        yield node.right  # Pause here, hand value to caller
    # Reaching the end raises StopIteration automatically
```

| Aspect | `return` (regular function) | `yield` (generator function) |
|---|---|---|
| Call returns | The computed value | A generator object |
| Body executes when | The function is called | `next()` is called on the generator |
| Local state | Destroyed after return | Frozen between yields |
| Memory | Entire result at once | One item at a time |
| Can produce | One value | Arbitrarily many values |

---

### What Is a Generator Object?

A generator object is an **iterator** — it implements the iterator protocol with `__iter__` and `__next__` methods. You advance it by calling `next()` on it, or implicitly through a `for` loop, `list()`, `extend()`, etc.

```python
def simple_generator():
    print("Before first yield")
    yield 1
    print("Before second yield")
    yield 2
    print("Before third yield")
    yield 3
    print("Generator exhausted")

gen = simple_generator()   # Nothing printed yet — body has NOT run
print(type(gen))           # <class 'generator'>

print(next(gen))           # Prints: "Before first yield", then returns 1
print(next(gen))           # Prints: "Before second yield", then returns 2
print(next(gen))           # Prints: "Before third yield", then returns 3
next(gen)                  # Prints: "Generator exhausted", then raises StopIteration
```

The generator object keeps its execution frame **frozen** between `next()` calls — all local variables, the instruction pointer, and the call stack frame are preserved.

---

### Answering Your Three Specific Questions

#### 1. What happens when `_get_child_candidates` is called?

Calling `node._get_child_candidates(distance, min_dist, max_dist)` does **not** execute any of the `if` statements. It immediately returns a generator object. The body is completely frozen, waiting for someone to request the first value.

#### 2. Is a list returned? A single element? Is it called again?

A **generator object** is returned — not a list and not a single element. It will yield at most two values (the left child, then the right child), depending on which `if` conditions are true. It is not "called again"; the same generator object is advanced when iterated.

#### 3. When will subsequent calls stop?

The generator is exhausted (raises `StopIteration` internally) when execution falls off the end of the function — after both `if` blocks have been evaluated. Since `candidates.extend(...)` consumes the generator fully, it drains all yielded values in one shot.

#### Step-by-Step Walk Through the Caller

```python
result, candidates = [], [self]
while candidates:
    node = candidates.pop()                                     # (A)
    distance = node._get_dist(obj)                             # (B)
    if distance <= max_dist and distance >= min_dist:
        result.extend(node._values)                            # (C)
    candidates.extend(                                         # (D)
        node._get_child_candidates(distance, min_dist, max_dist)
    )
return result
```

- **(A)** Pop one node off the candidate stack.
- **(B)** Compute the distance from the query object to that node.
- **(C)** If it's within the desired range, collect its values.
- **(D)** Call `_get_child_candidates(...)`, which returns a generator **instantly**. `list.extend()` then iterates that generator — pulling values via `next()` — appending each yielded child to `candidates`. Each `if` check runs lazily, yielding 0, 1, or 2 children.

The loop terminates when `candidates` becomes empty: no more children are yielded to extend the list.

---

### A Self-Contained Illustration

```python
from __future__ import annotations
from dataclasses import dataclass, field
from typing import Iterator


@dataclass
class TreeNode:
    value: int
    left: TreeNode | None = field(default=None, repr=False)
    right: TreeNode | None = field(default=None, repr=False)

    def children(self) -> Iterator[TreeNode]:
        if self.left is not None:
            yield self.left
        if self.right is not None:
            yield self.right


def breadth_first(root: TreeNode) -> list[int]:
    result: list[int] = []
    candidates: list[TreeNode] = [root]

    while candidates:
        node = candidates.pop(0)
        result.append(node.value)
        candidates.extend(node.children())  # Generator consumed here

    return result


# Tree:   1
#        / \
#       2   3
#      /
#     4
root = TreeNode(1, TreeNode(2, TreeNode(4)), TreeNode(3))
print(breadth_first(root))  # [1, 2, 3, 4]
```

`node.children()` never builds a temporary list — it hands values to `extend()` one at a time.

---

### `yield from`: Delegating to a Sub-Generator

Python 3.3+ introduced `yield from` to delegate to another iterable without a manual loop:

```python
def all_descendants(node: TreeNode) -> Iterator[TreeNode]:
    yield node
    for child in node.children():
        yield from all_descendants(child)  # Delegate to recursive call
```

This is equivalent to `for item in sub_gen: yield item`, but more efficient and cleaner.

---

### Memory Efficiency: Why This Matters

For a tree with one million nodes, the `return`-based approach forces every candidate into memory at once. The generator-based approach allocates only the current generator frame — a fixed, small amount of memory regardless of tree size. For large datasets, pipelines built from generators can process data in **constant memory**, streaming results rather than buffering them.

---

### Key Takeaways

1. A function containing `yield` is a **generator function**. Calling it returns a **generator object** without executing any of its body.
2. The body executes **lazily**, one `yield` at a time, pausing between each one.
3. All local state (variables, instruction pointer) is **preserved** between yields.
4. Generators are **single-use iterators** — once exhausted, they are done.
5. `list.extend()`, `for` loops, and `list()` all consume generators transparently by calling `next()` until `StopIteration` is raised.
6. The primary benefits are **memory efficiency** and the ability to represent **infinite or very large sequences** without computing them all upfront.
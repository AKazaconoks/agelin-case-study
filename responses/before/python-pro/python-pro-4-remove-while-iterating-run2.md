<!-- before / python-pro / python-pro-4-remove-while-iterating / run 2 -->

**Duration**: 47.0s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the expert Python answer from the `python-pro` agent:

---

## Why Mutating a List During Iteration Is Dangerous

Python's `for` loop tracks the current index internally. When you remove an element, every subsequent element shifts left by one position, causing the iterator to **skip the element immediately after the removed one** — silently, with no exception.

```python
items = [2, 4, 6]
for x in items:
    if x % 2 == 0:
        items.remove(x)

print(items)  # [4] — 4 and 6 were skipped entirely
```

Every approach below avoids that trap.

---

## 1. List Comprehension (Idiomatic, Preferred)

```python
somelist = [tup for tup in somelist if not determine(tup)]
```

- **O(n)** time, **O(n)** space (new list allocated).
- Most readable and Pythonic. Use this by default.

---

## 2. `filter()` / `itertools.filterfalse()`

```python
from itertools import filterfalse

somelist = list(filterfalse(determine, somelist))
```

- Lazy iterator — memory-efficient when chaining further operations.
- Slightly less readable than a comprehension for most audiences.

---

## 3. Iterate Over a Shallow Copy (`somelist[:]`)

```python
for tup in somelist[:]:       # iterate over the copy
    if determine(tup):
        somelist.remove(tup)  # mutate the original safely
```

- Familiar imperative style, easy to add side-effects.
- **O(n²)** due to `remove`'s linear scan per deletion. Avoid for large lists.

---

## 4. Reverse Iteration with `del` / `pop`

Walking backwards means removing at index `i` never affects indices not yet visited.

```python
for i in reversed(range(len(somelist))):
    if determine(somelist[i]):
        del somelist[i]
```

- Modifies in-place — all references to the list see the update.
- Still **O(n²)** worst case, but faster than `remove` (no linear search needed).

---

## 5. In-Place Slice Assignment (Best of Both Worlds)

```python
somelist[:] = [tup for tup in somelist if not determine(tup)]
```

- **O(n)** time, in-place — all existing references to `somelist` see the filtered result.
- The key difference from approach #1:

```python
a = [1, 2, 3, 4, 5]
b = a

a = [x for x in a if x % 2]   # rebinds a — b is UNCHANGED: [1,2,3,4,5]
a[:] = [x for x in a if x % 2] # mutates in-place — b reflects change: [1,3,5]
```

---

## Summary

| Approach | Time | In-Place | Readability |
|---|---|---|---|
| List comprehension (rebind) | O(n) | No | Excellent |
| `filterfalse` / `filter` | O(n) lazy | No | Good |
| Copy + `remove` | O(n²) | Yes | Good |
| Reverse `del` / `pop` | O(n²) | Yes | Moderate |
| Slice assignment `[:]` | O(n) | Yes | Good |

**Recommendation:** Use a **list comprehension** (`somelist = [tup for tup in somelist if not determine(tup)]`) in the vast majority of cases. Switch to **slice assignment** (`somelist[:] = ...`) when other references to the same list object must see the change.
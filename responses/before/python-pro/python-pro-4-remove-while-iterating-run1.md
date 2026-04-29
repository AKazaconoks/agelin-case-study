<!-- before / python-pro / python-pro-4-remove-while-iterating / run 1 -->

**Duration**: 50.6s
**Strict pass**: false
**Timed out**: false
**Failure reason**: assertion failed

---
## How to Remove Items from a List While Iterating

### 1. Why Naive In-Place Removal Is Broken

Removing items directly during a `for` loop causes a **skip-ahead bug** because Python's list iterator advances by index position. When you remove an element, every subsequent element shifts left — so the iterator skips the element that slid into the removed item's slot.

```python
somelist = [2, 4, 6, 7]
for item in somelist:
    if item % 2 == 0:
        somelist.remove(item)

print(somelist)  # [4, 7] -- WRONG, 4 was skipped entirely
```

---

### 2. The Idiomatic Pythonic Solution: List Comprehension

Rebuild the list, keeping only items that do **not** meet the removal criteria:

```python
somelist = [tup for tup in somelist if not determine(tup)]
```

Or equivalently with `filter()`:

```python
somelist = list(filter(lambda tup: not determine(tup), somelist))
```

This is clear, correct, and fast — reach for this in virtually all cases.

---

### 3. In-Place Mutation (When the Caller Holds a Reference)

If other parts of your code hold a reference to the original list object, rebinding `somelist` won't help — they still point at the old list. Use slice assignment instead:

```python
somelist[:] = [tup for tup in somelist if not determine(tup)]
```

`somelist[:] = ...` replaces the *contents* of the existing list without creating a new object:

```python
data = [(1, 'a'), (2, 'b'), (3, 'c')]
ref = data  # another reference to the same object

data[:] = [tup for tup in data if not determine(tup)]

print(data is ref)  # True — same object, mutated in place
```

---

### 4. Caveats

**Large lists** — use a generator to avoid peak memory doubling:
```python
somelist[:] = (tup for tup in somelist if not determine(tup))
```

**Iterating backwards with `del`** — valid but non-idiomatic, avoids the skip-ahead bug since removing from the end doesn't affect earlier indices:
```python
for i in range(len(somelist) - 1, -1, -1):
    if determine(somelist[i]):
        del somelist[i]
```

---

### Summary

| Approach | In-place? | When to use |
|---|---|---|
| `list = [x for x in list if not f(x)]` | No (rebind) | **Default choice** |
| `list[:] = [x for x in list if not f(x)]` | Yes | Multiple references to same list |
| `list[:] = (x for x in list if not f(x))` | Yes | Very large lists |
| Reverse `range` + `del` | Yes | Avoid unless profiling demands it |
| `somelist.remove(item)` inside `for` | — | **Never — buggy** |

**Reach for the list comprehension first.** Switch to `[:]` slice-assignment only when you need the original list object mutated in place.
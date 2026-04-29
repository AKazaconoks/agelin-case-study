<!-- after / python-pro / python-pro-4-remove-while-iterating / run 2 -->

**Duration**: 39.0s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
## How to Remove Items from a List While Iterating

### Why naive in-place removal is buggy

Removing items directly during a forward `for` loop causes the iterator to skip elements because Python advances by index after each step, but removal shifts everything left.

```python
# BUG DEMONSTRATION — do not use this pattern
nums = [2, 4, 6, 8]
for n in nums:
    if n % 2 == 0:
        nums.remove(n)

print(nums)  # [4, 8]  <- 4 and 8 were skipped entirely
```

After removing `2` (index 0), `4` slides to index 0, but the iterator moves to index 1 (`6`). The element `4` is never visited.

---

### Approach 1 — List comprehension (idiomatic, preferred)

Rebuild the list keeping only items that should **not** be removed:

```python
somelist = [tup for tup in somelist if not determine(tup)]
```

Or with `filter()`:

```python
somelist = list(filter(lambda tup: not determine(tup), somelist))
```

**When to use:** Almost always. O(n), clear intent, no mutation hazards.

---

### Approach 2 — Iterate over a copy with `somelist[:]`

Iterates a snapshot; removes from the real list by value. Useful when the list is bound in multiple places and must be mutated in-place.

```python
for tup in somelist[:]:
    if determine(tup):
        somelist.remove(tup)
```

**Caveat:** `list.remove()` removes the *first* occurrence. If duplicates are possible, prefer approach 1 or 3.

---

### Approach 3 — Reverse iteration with `del somelist[i]`

Iterating backwards means removals never affect the indices of items not yet visited:

```python
for i in range(len(somelist) - 1, -1, -1):
    if determine(somelist[i]):
        del somelist[i]
```

**When to use:** When you need the index for other logic, or duplicates make value-based removal unreliable.

---

### Summary

| Approach | Mutates in-place | Safe with duplicates | Idiomatic |
|---|---|---|---|
| List comprehension | No (rebinds name) | Yes | **Yes — prefer this** |
| `filter()` | No (rebinds name) | Yes | Yes |
| Copy + `.remove()` | Yes | No | Acceptable |
| Reverse `del somelist[i]` | Yes | Yes | When index needed |

Use the **list comprehension** unless you have a specific reason to mutate the list in-place.
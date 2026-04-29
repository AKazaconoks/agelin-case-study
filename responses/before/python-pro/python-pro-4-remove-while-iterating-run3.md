<!-- before / python-pro / python-pro-4-remove-while-iterating / run 3 -->

**Duration**: 57.3s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the answer from the `python-pro` agent:

---

## Removing Items From a List While Iterating in Python

This is one of the most common Python pitfalls. The short answer: **never mutate a list directly while iterating over it with a `for` loop.**

---

### 1. Why Naive In-Place Removal Is Broken

When you call `list.remove()` or `del` mid-iteration, you shift the underlying indices, causing the iterator to skip elements silently.

```python
somelist = [1, 2, 2, 3]

for item in somelist:
    if item == 2:
        somelist.remove(item)  # removes FIRST occurrence each time

print(somelist)  # [1, 2, 3]  <-- one '2' survived!
```

As the list shrinks, the iterator advances past elements that were never evaluated.

---

### 2. Idiomatic Approaches

#### Approach A: List Comprehension (Recommended)

```python
somelist = [tup for tup in somelist if not determine(tup)]
```

- Most readable and Pythonic.
- Allocates a new list (O(n) memory).
- **Rebinds** the variable — other references to the original list won't see the change.

---

#### Approach B: `filter()`

```python
somelist = list(filter(lambda tup: not determine(tup), somelist))
```

- Great when you already have a well-named predicate function.
- Same O(n) profile as a comprehension.

---

#### Approach C: Iterate Over a Shallow Copy

```python
for tup in somelist[:]:       # iterate a copy
    if determine(tup):
        somelist.remove(tup)  # mutate the original safely
```

- Mutates the original list object in place.
- `remove()` is O(n) per call → O(n²) overall. Avoid for large lists.

---

#### Approach D: In-Place Slice Assignment (Best of Both Worlds)

```python
somelist[:] = [tup for tup in somelist if not determine(tup)]
```

- Combines comprehension clarity with in-place mutation.
- All other references to the list see the change immediately.
- **Preferred when the list is shared or passed by reference.**

---

#### Approach E: Reverse Iteration with `del` (Niche)

```python
for i in range(len(somelist) - 1, -1, -1):
    if determine(somelist[i]):
        del somelist[i]
```

- Truly in-place, O(1) extra memory per removal.
- Each `del` shifts elements — still O(n²) overall.
- Useful when you also need the index.

---

### 3. When to Prefer Each Approach

| Scenario | Best Approach |
|---|---|
| General case, no external references | **List comprehension (A)** |
| Clean predicate function exists | **`filter()` (B)** |
| Other code holds a reference to the list | **Slice assignment (D)** |
| In-place mutation, small list | **Copy + `remove()` (C)** |
| Need the index; memory very tight | **Reverse iteration (E)** |

---

### 4. Mutating vs. Rebinding — The Key Distinction

```python
original = [(1, 'a'), (-1, 'b'), (2, 'c')]
alias = original  # alias points to the SAME list object

# Rebinding — alias is NOT updated:
original = [t for t in original if not determine(t)]
print(alias)  # [( 1, 'a'), (-1, 'b'), (2, 'c')]  -- unchanged!

# In-place mutation — alias IS updated:
original[:] = [t for t in original if not determine(t)]
print(alias)  # [(1, 'a'), (2, 'c')]  -- reflects the change
```

**Rule:** If the list was passed into a function or is shared between objects, use an **in-place approach (C, D, or E)**. If the list is local to the current scope, a plain **comprehension (A)** is simplest and fastest.

---

### TL;DR

- **Rebind acceptable:** `somelist = [t for t in somelist if not determine(t)]`
- **Must mutate in place:** `somelist[:] = [t for t in somelist if not determine(t)]`

Both are O(n), readable, and correct.
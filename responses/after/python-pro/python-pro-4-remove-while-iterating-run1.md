<!-- after / python-pro / python-pro-4-remove-while-iterating / run 1 -->

**Duration**: 45.8s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
**The core insight:** mutating a list while iterating over it skips elements and produces wrong results. Every correct approach either iterates a copy, builds a new list, or uses a reverse index walk.

---

**Approach 1: List comprehension (preferred)**

```python
somelist = [tup for tup in somelist if not determine(tup)]
```

Rebuilds the list in one pass. Clearest intent, fastest in CPython.

---

**Approach 2: Iterate a copy, mutate original**

```python
for tup in somelist[:]:          # somelist[:] is a shallow copy
    if determine(tup):
        somelist.remove(tup)     # removes first matching value — O(n) per call
```

Use this when you need side effects inside the loop alongside removal. Note: `list.remove` finds by value, so it silently drops the *first* occurrence if duplicates exist.

---

**Approach 3: Reverse index walk (in-place, no copy)**

```python
for i in range(len(somelist) - 1, -1, -1):
    if determine(somelist[i]):
        del somelist[i]
```

Safe because removing index `i` only shifts elements to its right — which have already been visited.

---

**Approach 4: `filter`**

```python
somelist = list(filter(lambda tup: not determine(tup), somelist))
```

Equivalent to the comprehension; useful when `determine` is already a named callable.

---

**The classic bug to avoid:**

```python
# BROKEN: skips elements because removal shifts indices mid-iteration
for tup in somelist:
    if determine(tup):
        somelist.remove(tup)   # don't do this
```

---

**When to use which:**

| Situation | Approach |
|---|---|
| Default / readability matters | Comprehension |
| Need loop body side effects too | Copy + iterate (`[:]`) |
| Must mutate in-place, large list | Reverse index walk |
| Predicate is already a callable | `filter` |
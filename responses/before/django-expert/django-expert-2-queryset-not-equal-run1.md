<!-- before / django-expert / django-expert-2-queryset-not-equal / run 1 -->

**Duration**: 35.0s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here's the expert answer from the Django agent:

---

## Django QuerySet: Not-Equals Filtering

### 1. Does Django have a `__ne` lookup?

**No.** Django has no `__ne` or `__neq` field lookup. The comparison lookups are `__gt`, `__gte`, `__lt`, `__lte`, `__exact`, `__in`, `__isnull`, etc. — but not `__ne`.

---

### 2. The correct approach: `.exclude()`

Use `.exclude()` with the positive condition:

```python
# x != 5
results = Model.objects.exclude(x=5)
```

---

### 3. Critical distinction: single vs. chained `.exclude()`

This is where most developers get tripped up.

**Single `.exclude()` — AND inside the NOT:**
```python
# SQL: WHERE NOT (a = True AND x = 5)
results = Model.objects.exclude(a=True, x=5)
```

**Chained `.exclude()` — separate NOTs:**
```python
# SQL: WHERE NOT (a = True) AND NOT (x = 5)
results = Model.objects.exclude(a=True).exclude(x=5)
```

These produce **different results**.

---

### 4. What you probably want

If the goal is "records where `a=True` but `x` is not 5":

```python
results = Model.objects.filter(a=True).exclude(x=5)
```

---

### 5. Your current approach is overcomplicated (and incorrect)

```python
# What this actually does:
results = Model.objects.exclude(a=True, x__lt=5).exclude(a=True, x__gt=5)
# Keeps: a=False (any x)  OR  a=True AND x=5
# This is the OPPOSITE of what you want!
```

---

### 6. Using `Q` objects for complex negation

```python
from django.db.models import Q

# a=True and x != 5
results = Model.objects.filter(Q(a=True) & ~Q(x=5))

# NOT (a=True AND x=5)
results = Model.objects.filter(~Q(a=True, x=5))
```

---

### TL;DR

| Goal | Correct syntax |
|---|---|
| `x != 5` | `.exclude(x=5)` |
| `a=True` and `x != 5` | `.filter(a=True).exclude(x=5)` |
| Complex negation | `~Q(...)` inside `.filter()` |
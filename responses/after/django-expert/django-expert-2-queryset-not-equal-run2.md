<!-- after / django-expert / django-expert-2-queryset-not-equal / run 2 -->

**Duration**: 30.0s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here's the answer from the Django expert:

---

## Django "Not Equals" Filtering

Django has no `__ne` lookup, but there are clean ways to achieve this.

### Correct idiomatic approach

```python
# Simple "not equals" — use exclude() with exact match
results = Model.objects.exclude(x=5)

# Your case (a=True AND x != 5)
results = Model.objects.filter(a=True).exclude(x=5)

# Alternative with Q objects
from django.db.models import Q
results = Model.objects.filter(Q(a=True) & ~Q(x=5))
```

---

### Key: `exclude()` semantics (AND vs OR)

This is the critical gotcha. Conditions **within a single `exclude()` call** are joined with **AND** in the SQL `NOT (...)`, meaning the whole condition is negated as a unit:

```python
# Excludes rows where (a=True AND x=5)
Model.objects.exclude(a=True, x=5)  # NOT (a=True AND x=5)

# Chained: excludes rows where a=True, THEN rows where x=5 — AND logic
Model.objects.exclude(a=True).exclude(x=5)  # NOT a=True AND NOT x=5
```

---

### Your workaround is incorrect

```python
# This excludes: (a=True AND x<5) AND (a=True AND x>5)
# That combination can never simultaneously be true for any row,
# so it ends up excluding too much or too little
results = Model.objects.exclude(a=True, x__lt=5).exclude(a=True, x__gt=5)
```

**Use this instead:**

```python
results = Model.objects.filter(a=True).exclude(x=5)
```

---

### Q objects for complex cases

```python
from django.db.models import Q

# NOT x=5 AND NOT y=10
Model.objects.filter(~Q(x=5) & ~Q(y=10))

# Mixed AND/OR with NOT
Model.objects.filter(Q(a=True) & (Q(x=1) | ~Q(y=2)))

# Exclude if x=5 OR y=10
Model.objects.exclude(Q(x=5) | Q(y=10))
```

**Bottom line:** Use `filter(a=True).exclude(x=5)` for your case — simple, readable, and correct.
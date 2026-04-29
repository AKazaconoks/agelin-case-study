<!-- after / django-expert / django-expert-2-queryset-not-equal / run 3 -->

**Duration**: 34.1s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the Django expert's answer:

---

## Django QuerySet "Not Equals" — The Complete Answer

### Does Django have a `__ne` lookup?

**No.** Django deliberately omits `__ne` because negation logic can be ambiguous with NULL values and complex queries.

### Correct ways to express "not equals"

```python
from django.db.models import Q

# "Give me records where a=True but x is not 5"
results = Model.objects.filter(a=True).exclude(x=5)

# Using Q objects with negation (~Q)
results = Model.objects.filter(Q(a=True) & ~Q(x=5))

# Exclude records where BOTH a=True AND x=5
results = Model.objects.exclude(a=True, x=5)
```

### Why the original workaround is actually wrong

```python
# WRONG — this never excludes records where x=5!
results = Model.objects.exclude(a=True, x__lt=5).exclude(a=True, x__gt=5)
```

The two chained `exclude()` calls remove rows where `x < 5` and rows where `x > 5` — but **rows where `x == 5` slip through entirely.**

### Critical `exclude()` gotcha: AND vs OR semantics

```python
# Multiple kwargs in ONE exclude() → excludes rows where ALL conditions are true (AND)
Model.objects.exclude(a=True, x=5)       # drops rows where a=True AND x=5

# Chained exclude() calls → each further narrows, effectively OR-ing the exclusions
Model.objects.exclude(a=True).exclude(x=5)  # drops rows where a=True, then also drops where x=5
```

### NULL handling

```python
# exclude() ignores NULLs — if x can be NULL and you want to keep those rows:
results = Model.objects.filter(
    Q(a=True) & (Q(x__isnull=True) | ~Q(x=5))
)
```

**Bottom line:** Use `filter(...).exclude(x=5)` or `filter(~Q(x=5))` for not-equals. No `__ne` exists, and the `__lt` + `__gt` workaround was both incorrect and unnecessarily complex.
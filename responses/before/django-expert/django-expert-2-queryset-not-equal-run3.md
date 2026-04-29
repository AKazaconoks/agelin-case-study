<!-- before / django-expert / django-expert-2-queryset-not-equal / run 3 -->

**Duration**: 36.2s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here's the expert answer from the Django agent:

---

## Django QuerySet "Not Equals" — The Right Way

### Why there's no `__ne` lookup

Django deliberately omits `__ne` for a few reasons:
- SQL `!=` doesn't match `NULL` values, which causes silent surprises
- Forcing you to use `exclude()` makes intent explicit
- It keeps inclusion and exclusion logic cleanly separated

---

### The correct idiomatic approach

Use `exclude()`:

```python
# General case: x != 5
results = Model.objects.exclude(x=5)

# Your specific case: a=True AND x != 5
results = Model.objects.filter(a=True).exclude(x=5)
```

---

### Your workaround has a bug

```python
# BUGGY
results = Model.objects.exclude(a=True, x__lt=5).exclude(a=True, x__gt=5)
```

This incorrectly excludes rows where `a=True` AND `x=5` — exactly the records you want to **keep**. It also drops rows where `a=False` entirely. The two chained `exclude()` calls are more restrictive than intended.

---

### Recommended solutions

**Option 1 — Simple filter + exclude (best for your case):**
```python
results = Model.objects.filter(a=True).exclude(x=5)
```

**Option 2 — Q objects for complex boolean logic:**
```python
from django.db.models import Q

results = Model.objects.filter(Q(a=True) & ~Q(x=5))
```

**Option 3 — NULL-aware (if `x` can be NULL):**
```python
results = Model.objects.filter(a=True).exclude(x=5).exclude(x__isnull=True)
# or to include NULLs as "not equal":
results = Model.objects.filter(Q(a=True) & (Q(x__isnull=True) | ~Q(x=5)))
```

**Option 4 — Excluding multiple values:**
```python
results = Model.objects.filter(a=True).exclude(x__in=[5, 6, 7])
```

---

**TL;DR:** `Model.objects.filter(a=True).exclude(x=5)` is the clean, correct solution. The `~Q()` negation is the power tool when you need complex boolean combinations.
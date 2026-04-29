<!-- after / django-expert / django-expert-2-queryset-not-equal / run 1 -->

**Duration**: 26.6s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the django-expert's answer:

---

## Why Django doesn't have `__ne`

Django intentionally omits a `__ne` (not equals) lookup because it can be ambiguous with SQL `NULL` semantics, and the developers preferred explicit approaches using `exclude()` or `Q` objects with `~` (the NOT operator).

---

## Correct ways to express "not equals"

**1. `exclude()` with the positive condition:**
```python
# Records where x is NOT equal to 5
results = Model.objects.exclude(x=5)
```

**2. `Q` objects with negation:**
```python
from django.db.models import Q

results = Model.objects.filter(~Q(x=5))
results = Model.objects.filter(~Q(x=5) | Q(a=False))  # complex conditions
```

---

## Your chained `exclude()` workaround is WRONG

```python
# ❌ Incorrect
results = Model.objects.exclude(a=True, x__lt=5).exclude(a=True, x__gt=5)
```

This generates:
```sql
WHERE NOT (a=true AND x < 5) AND NOT (a=true AND x > 5)
```

This **includes** rows where `a=True` and `x=5` — the opposite of what you likely want — plus all rows where `a=False`.

---

## Correct solutions for your use case

```python
# Records where a=True AND x != 5
results = Model.objects.filter(a=True).exclude(x=5)

# Equivalent with Q objects:
results = Model.objects.filter(Q(a=True) & ~Q(x=5))

# Records where NOT (a=True AND x=5):
results = Model.objects.filter(~Q(a=True, x=5))
```

---

**Key takeaway:** Use `exclude()` for simple not-equals on a single field, and `Q` objects with `~` for complex NOT logic. The two-chained-`exclude()` approach has different SQL semantics than most people expect.
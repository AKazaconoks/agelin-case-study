<!-- before / django-expert / django-expert-2-queryset-not-equal / run 2 -->

**Duration**: 40.2s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here's the expert answer from the Django agent:

---

## Why There's No `__ne` Lookup in Django

Django deliberately omits a `__ne` lookup. The main reasons:

1. **SQL semantics complexity**: `!=` and `NOT (field = value)` behave differently around `NULL` values
2. **Unified negation API**: All negation goes through `.exclude()` for consistency

---

## The Correct Idiomatic Solution

For `a=True AND x!=5`, the simple and correct approach is:

```python
results = Model.objects.filter(a=True).exclude(x=5)
```

Generated SQL:
```sql
SELECT * FROM myapp_model WHERE a = true AND x != 5;
```

---

## Critical: Single vs. Chained `.exclude()` Have Different Semantics

This is the most important thing to understand:

**Single `.exclude()` with multiple conditions — uses OR logic internally (De Morgan's law):**
```python
# Excludes rows where (a=True AND x=5) → keeps rows where (a!=True OR x!=5)
Model.objects.exclude(a=True, x=5)
# SQL: WHERE NOT (a = true AND x = 5)
```

**Chained `.exclude()` calls — AND logic:**
```python
# Excludes a=True, then also excludes x=5
Model.objects.exclude(a=True).exclude(x=5)
# SQL: WHERE NOT (a = true) AND NOT (x = 5)
```

---

## Using `Q` Objects for Complex Cases

```python
from django.db.models import Q

# a=True AND NOT x=5  (most explicit form)
Model.objects.filter(Q(a=True) & ~Q(x=5))

# NOT (a=True OR x=5)
Model.objects.exclude(Q(a=True) | Q(x=5))
```

---

## The Asker's Workaround Was Incorrect

```python
# Original workaround — wrong and overcomplicated:
Model.objects.exclude(a=True, x__lt=5).exclude(a=True, x__gt=5)
```

This doesn't correctly express the intent and is unnecessarily complex. The correct one-liner is simply:

```python
Model.objects.filter(a=True).exclude(x=5)
```

---

## Bonus: Watch Out for NULLs

`exclude(x=5)` **will include** rows where `x IS NULL` (since `NULL != 5` in SQL). If you need to exclude NULLs too:

```python
Model.objects.filter(a=True).exclude(Q(x=5) | Q(x__isnull=True))
```
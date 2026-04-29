<!-- before / django-expert / django-expert-1-null-vs-blank / run 2 -->

**Duration**: 55.9s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
## Understanding `null=True` vs `blank=True` in Django

**Core distinction:**

- **`null=True`** — database level: allows `NULL` to be stored in the column
- **`blank=True`** — form/validation level: allows empty values during form validation

These are independent concerns, and confusing them is one of the most common Django pitfalls.

---

## Field-by-Field Breakdown

### `CharField` / `TextField`

```python
name = models.CharField(max_length=100, blank=True)       # ✅ Recommended
name = models.CharField(max_length=100, null=True)        # ⚠️ Unusual
name = models.CharField(max_length=100, null=True, blank=True)  # ⚠️ Inconsistent
```

- **`blank=True` only** is the Django convention. An empty submission stores `""`, not `NULL`.
- Using `null=True` on text fields creates two representations of "no data" (`NULL` and `""`), making queries like `field=""` vs `field__isnull=True` inconsistent.

---

### `ForeignKey`

```python
author = models.ForeignKey(User, on_delete=models.CASCADE, null=True, blank=True)  # ✅ Correct
author = models.ForeignKey(User, on_delete=models.CASCADE, blank=True)             # ❌ DB error
```

- `blank=True` alone will cause database integrity errors — FK columns can't store an empty string.
- For optional foreign keys, **always use both** `null=True, blank=True`.

---

### `ManyToManyField`

```python
tags = models.ManyToManyField(Tag, blank=True)             # ✅ Correct
tags = models.ManyToManyField(Tag, null=True)              # ❌ System check error
```

- `null=True` is **not valid** on M2M fields — Django raises an error.
- "Empty" is handled naturally: the join table simply has no rows for that instance.
- Use **`blank=True` only**.

---

### `DateTimeField` / `IntegerField` / `DecimalField`

```python
published_at = models.DateTimeField(null=True, blank=True)  # ✅ Correct for optional
published_at = models.DateTimeField(blank=True)             # ❌ DB error (can't store "")
```

- These fields can't store empty strings, so `blank=True` alone will cause errors.
- For optional numeric/date fields, **use both** `null=True, blank=True`.

---

## Summary Table

| Field Type | Recommended | Reason |
|---|---|---|
| `CharField` / `TextField` | `blank=True` | Avoids NULL vs `""` ambiguity |
| `ForeignKey` (optional) | `null=True, blank=True` | FK can't store `""` |
| `ManyToManyField` (optional) | `blank=True` | `null=True` not supported |
| `DateTimeField` (optional) | `null=True, blank=True` | Can't store `""` |
| `IntegerField` / `DecimalField` (optional) | `null=True, blank=True` | Distinguishes 0 from "no value" |
| Any required field | *(neither)* | Default behavior |

---

## Practical Example

```python
class BlogPost(models.Model):
    title = models.CharField(max_length=200)                              # required
    subtitle = models.CharField(max_length=200, blank=True)              # optional text
    author = models.ForeignKey(User, on_delete=models.CASCADE,
                               null=True, blank=True)                    # optional FK
    tags = models.ManyToManyField('Tag', blank=True)                     # optional M2M
    published_at = models.DateTimeField(null=True, blank=True)           # optional date
    created_at = models.DateTimeField(auto_now_add=True)                 # auto-managed
```

---

## Advantages / Disadvantages Summary

| Option | Advantages | Disadvantages |
|---|---|---|
| `null=True` only | DB is explicit about nullability; good for programmatic use | Forms still require values; poor UX |
| `blank=True` only | Good UX in forms; Django convention for text | Causes DB errors on non-text fields |
| `null=True, blank=True` | Truly optional everywhere; correct for FK/date/numeric | Creates NULL vs `""` inconsistency on text fields |

**Rule of thumb:** text fields → `blank=True` only; everything else that's optional → `null=True, blank=True`.
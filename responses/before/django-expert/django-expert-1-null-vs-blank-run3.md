<!-- before / django-expert / django-expert-1-null-vs-blank / run 3 -->

**Duration**: 46.7s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
## Core Conceptual Difference

The fundamental distinction is **where** these parameters operate:

- **`null=True`** — Database-level: allows `NULL` in the SQL column
- **`blank=True`** — Validation-level: allows empty values in Django forms/serializers

They live in completely different layers of your stack.

---

## Field-by-Field Breakdown

### `CharField` / `TextField`

| Option | Database | Forms | Verdict |
|--------|----------|-------|---------|
| `null=True` only | Allows NULL | Required | Avoid — creates two representations of "empty" (`""` and `NULL`) |
| `blank=True` only | Empty string `""` | Optional | **Recommended** — Django convention for strings |
| `null=True, blank=True` | Allows NULL | Optional | Avoid — Django docs explicitly warn against this for string fields |

Django's convention is to store empty strings as `""`, not `NULL`. Mixing them leads to inconsistent data and queries like `filter(name="") | filter(name__isnull=True)`.

---

### `ForeignKey` / `OneToOneField`

| Option | Database | Forms | Verdict |
|--------|----------|-------|---------|
| `null=True` only | Allows NULL FK | Required | Use when you want programmatic nullability but required in forms |
| `blank=True` only | NOT NULL | Optional | **Broken** — form can submit empty, DB will reject it |
| `null=True, blank=True` | Allows NULL FK | Optional | **Recommended** for optional relationships |

```python
# Optional FK — correct pattern
category = models.ForeignKey(Category, on_delete=models.SET_NULL, null=True, blank=True)
```

---

### `ManyToManyField`

`null=True` has **no effect** — the relationship lives in a join table, not the model's own column.

```python
tags = models.ManyToManyField(Tag, blank=True)  # null=True is meaningless here
```

---

### `DateTimeField` / `IntegerField` / `DecimalField`

These have no natural "empty string" equivalent.

| Option | Verdict |
|--------|---------|
| `blank=True` only | Broken — empty form input can't be stored |
| `null=True, blank=True` | **Recommended** for optional non-string fields |

```python
published_at = models.DateTimeField(null=True, blank=True)  # correct
price = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
```

---

## Summary Table

| Field Type | Recommended | Reason |
|---|---|---|
| `CharField`, `TextField` | `blank=True` only | Store `""` not `NULL` |
| `ForeignKey` (optional) | `null=True, blank=True` | NULL is the only valid "no relation" |
| `ManyToManyField` (optional) | `blank=True` only | `null` is ignored |
| `DateTimeField`, `IntegerField`, `DecimalField` (optional) | `null=True, blank=True` | No sensible empty value except NULL |

---

## Rule of Thumb

- **String-based fields**: `blank=True` is sufficient; avoid `null=True`
- **Everything else**: if the field is optional, you need `null=True, blank=True`
- `null=True` alone (without `blank=True`) is rarely useful — it means the DB accepts NULL but your forms still reject empty input
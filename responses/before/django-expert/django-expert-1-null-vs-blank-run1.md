<!-- before / django-expert / django-expert-1-null-vs-blank / run 1 -->

**Duration**: 49.3s
**Strict pass**: false
**Timed out**: false
**Failure reason**: assertion failed

---
Here is the expert answer from the Django agent:

---

## Core Concepts

### `null=True` — Database level
Controls whether the **database column** can store `NULL`. Affects schema generation and SQL queries.

### `blank=True` — Form validation level
Controls whether the field is **required in Django forms** (admin, ModelForms). Does **not** touch the database schema.

---

## Field-by-Field Breakdown

### `CharField` / `TextField`

| Option | DB | Form | Recommendation |
|---|---|---|---|
| `null=True` only | allows NULL | required | **Avoid** — creates dual representations (NULL vs `""`) |
| `blank=True` only | NOT NULL (stores `""`) | optional | **Recommended** for optional text |
| `null=True, blank=True` | allows NULL | optional | **Avoid** — inconsistent data (both NULL and `""` can exist) |

Django's convention for text fields is to store empty values as `""`, not `NULL`. Using `null=True` on a `CharField` forces you to check for two "empty" states.

---

### `ForeignKey` / `DecimalField` / `DateTimeField`

| Option | DB | Form | Recommendation |
|---|---|---|---|
| `null=True` only | allows NULL | required | Useful when the value is set programmatically but required in forms |
| `blank=True` only | NOT NULL | optional | **Avoid** — forms can submit empty, but DB can't store it → `IntegrityError` |
| `null=True, blank=True` | allows NULL | optional | **Recommended** for truly optional fields |

---

### `ManyToManyField`

- `null=True` has **no effect** — no column exists in the main table; the relationship is stored in an intermediate join table.
- Use `blank=True` only to make the selection optional in forms.

---

## Canonical Example

```python
class Article(models.Model):
    title = models.CharField(max_length=200)                        # required everywhere

    subtitle = models.CharField(max_length=100, blank=True)         # optional text: blank=True only
    summary = models.TextField(blank=True)

    category = models.ForeignKey(                                   # optional FK: both
        Category, null=True, blank=True, on_delete=models.SET_NULL
    )
    tags = models.ManyToManyField(Tag, blank=True)                  # optional M2M: blank=True only

    published_at = models.DateTimeField(null=True, blank=True)      # optional datetime: both
    created_at = models.DateTimeField(auto_now_add=True)            # auto: neither needed
```

---

## Quick Reference

| Field Type | Optional pattern | Why |
|---|---|---|
| `CharField` / `TextField` | `blank=True` | Store `""` not NULL — one empty state |
| `ForeignKey` | `null=True, blank=True` | Need NULL in DB for missing FK |
| `ManyToManyField` | `blank=True` | No DB column; NULL is meaningless |
| `DateTimeField` / `DecimalField` / `IntegerField` | `null=True, blank=True` | No sensible non-NULL default for "nothing" |

**Rule of thumb**: `null` is a database concern; `blank` is a form concern. For text fields, keep `null` out of it. For everything else that can be optional, you usually need both.
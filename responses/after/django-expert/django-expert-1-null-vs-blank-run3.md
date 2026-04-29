<!-- after / django-expert / django-expert-1-null-vs-blank / run 3 -->

**Duration**: 53.2s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the full answer from the `django-expert` agent:

---

## Django Model Field Options: `null=True` vs `blank=True` vs Both

### Conceptual Distinction

**`null=True`** — Database-level: allows `NULL` in the database column.
**`blank=True`** — Validation-level: allows empty values in Django forms and admin.

These are orthogonal concerns solving different problems.

---

### Field-by-Field Behavior

#### CharField / TextField

```python
class Article(models.Model):
    # BAD: creates "two empty values" problem
    title_bad = models.CharField(max_length=100, null=True, blank=True)

    # GOOD: Django convention for optional strings
    title_good = models.CharField(max_length=100, blank=True, default='')

    # REQUIRED (default behavior)
    slug = models.CharField(max_length=100)
```

**Why avoid `null=True` on string fields?**
- Creates two ways to represent "no value": empty string `''` and `NULL`
- Queries become inconsistent: `title__isnull=True` vs `title=''`
- Django convention is to use empty strings, not `NULL`, for absent string data

#### ForeignKey

```python
class Comment(models.Model):
    # Optional FK — NULL is the natural representation
    parent = models.ForeignKey('self', null=True, blank=True, on_delete=models.CASCADE)

    # Required FK
    article = models.ForeignKey(Article, on_delete=models.CASCADE)

    # Optional, set to NULL on delete
    moderator = models.ForeignKey(User, null=True, blank=True, on_delete=models.SET_NULL)
```

`null=True` makes sense here: there is no "two empty values" problem because FKs are stored as integers.

#### ManyToManyField

```python
class Post(models.Model):
    # M2M is always optional at DB level — use blank=True for forms
    tags = models.ManyToManyField('Tag', blank=True)
```

**`null=True` has no effect on M2M fields.** Django stores them in a separate junction table, so there is no column to be `NULL`. Adding it is redundant.

#### DateTimeField

```python
class Event(models.Model):
    created_at = models.DateTimeField(auto_now_add=True)   # always set
    published_at = models.DateTimeField(null=True, blank=True)  # fully optional
```

---

### The "Two Empty Values" Problem

```python
# With null=True on a string field, queries are ambiguous:
BlogPost.objects.filter(subtitle='')           # finds empty string rows
BlogPost.objects.filter(subtitle__isnull=True) # finds NULL rows
# You now have to check both to find "no value"
```

With `blank=True, default=''`, only the empty string exists — queries stay consistent.

---

### Advantages / Disadvantages Summary

| Option | CharField/TextField | ForeignKey | ManyToManyField | DateTimeField |
|---|---|---|---|---|
| **Default** (required) | Clean, consistent | Enforces relationship | Clean | Guarantees a value |
| **`blank=True` only** | ✅ Optional in forms, no DB nulls | DB still required | ✅ Optional selection | DB still required |
| **`null=True` only** | ❌ Two empty values | ✅ Optional FK | No effect | ✅ "Never happened" |
| **`null=True, blank=True`** | ❌ Confusing queries | ✅ Fully optional | Redundant `null` | ✅ Fully optional |

---

### Quick Reference

**Use `blank=True` alone for:**
- Optional `CharField` / `TextField`
- `ManyToManyField` (always)

**Use `null=True, blank=True` for:**
- Optional `ForeignKey`
- Optional `DateTimeField` / `DateField`
- Optional numeric fields (`IntegerField`, `DecimalField`, etc.)

**Never use `null=True` alone** — it allows DB nulls but form validation still requires a value, which is almost never the intent.

---

### The Django String Field Convention (TL;DR)

```python
# DO
optional_bio = models.TextField(blank=True, default='')

# DON'T
optional_bio = models.TextField(null=True, blank=True)
```

This keeps string field queries consistent and avoids the two-empty-values trap.
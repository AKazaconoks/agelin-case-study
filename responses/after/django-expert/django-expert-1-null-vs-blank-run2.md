<!-- after / django-expert / django-expert-1-null-vs-blank / run 2 -->

**Duration**: 57.0s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the django-expert agent's answer:

---

## Core Difference

**`null=True`** controls **database-level** behavior: whether the column can store `NULL`.

**`blank=True`** controls **form validation** behavior: whether Django forms/admin consider empty values valid.

---

## The Three Combinations

### 1. `null=True` only
```python
field = models.CharField(max_length=100, null=True)
```
- Database: `NULL` allowed
- Forms: Empty values **rejected**
- Use case: Fields set programmatically, not by users

### 2. `blank=True` only
```python
field = models.CharField(max_length=100, blank=True)
```
- Database: `NULL` **not allowed**
- Forms: Empty values **accepted** (Django converts to default)
- Use case: Optional user input with sensible DB defaults

### 3. `null=True, blank=True`
```python
field = models.CharField(max_length=100, null=True, blank=True)
```
- Database: `NULL` allowed
- Forms: Empty values **accepted**
- Use case: Truly optional fields

---

## Field-Specific Guidance

### CharField / TextField

**Avoid `null=True` for text fields.** It creates two "empty" states (`NULL` and `''`):

```python
# BAD: ambiguous empty state
name = models.CharField(max_length=100, null=True, blank=True)

# GOOD: empty string as the single "empty" state
name = models.CharField(max_length=100, blank=True, default='')
```

**Exception:** When you need to distinguish "unknown" (`NULL`) from "intentionally empty" (`''`).

---

### ForeignKey

```python
# Optional relationship - use null=True, blank=True
profile_pic = models.ForeignKey(Image, null=True, blank=True, on_delete=models.SET_NULL)

# Required relationship - no null/blank
customer = models.ForeignKey(User, on_delete=models.CASCADE)
```

`null=True` is the correct tool here — a missing FK is cleanly expressed as `NULL`.

---

### ManyToManyField

**Never use `null=True` — it's silently ignored.** M2M relationships live in a separate join table; "empty" just means zero rows.

```python
tags = models.ManyToManyField(Tag, blank=True)  # null=True has no effect
```

---

### DateTimeField

```python
last_login = models.DateTimeField(null=True, blank=True)   # optional, may not have occurred
created_at = models.DateTimeField(auto_now_add=True)        # required, no null/blank needed
birth_date  = models.DateField(null=True, blank=True)       # user-optional
```

Choose based on whether `NULL` has distinct semantic meaning from "not provided."

---

## Summary Table

| Pattern | DB | Forms | Best For |
|---|---|---|---|
| `null=True` only | NULL allowed | Rejects empty | System-managed fields |
| `blank=True` only | NULL not allowed | Accepts empty | Optional input with defaults |
| `null=True, blank=True` | NULL allowed | Accepts empty | Truly optional data |

---

## Key Takeaways

1. **Text fields:** Prefer `blank=True, default=''` — avoid `null=True`
2. **ForeignKey:** Use `null=True, blank=True` for optional relationships
3. **ManyToManyField:** Use `blank=True` only (`null=True` is a no-op)
4. **DateTimeField:** Use `null=True, blank=True` when the timestamp may not exist
5. **Adding `null=True`** to an existing field is safe; **removing it** requires a data migration to eliminate existing `NULL`s first
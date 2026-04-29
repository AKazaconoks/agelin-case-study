<!-- after / django-expert / django-expert-1-null-vs-blank / run 1 -->

**Duration**: 40.4s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the django-expert's answer:

---

## Database vs Validation Layer

**`null=True`** controls the **database layer** — whether the column can store `NULL` values.

**`blank=True`** controls the **validation layer** — whether Django forms and admin consider an empty value valid.

These are orthogonal concerns that often get confused.

---

## By Field Type

### CharField / TextField
```python
# AVOID: Creates two "empty" states (NULL and empty string)
models.CharField(max_length=100, null=True, blank=True)

# RECOMMENDED: Single empty state (empty string)
models.CharField(max_length=100, blank=True)

# REQUIRED field
models.CharField(max_length=100)
```

**Why avoid `null=True` on text fields?** You get two ways to represent "no data": `NULL` and `""`. This complicates queries:
```python
# Without null=True: simple
User.objects.filter(bio="")

# With null=True: complex
User.objects.filter(Q(bio="") | Q(bio__isnull=True))
```

### ForeignKey
```python
# Optional relationship
models.ForeignKey(User, null=True, blank=True, on_delete=models.CASCADE)

# Required relationship
models.ForeignKey(User, on_delete=models.CASCADE)
```

For `ForeignKey`, **`null=True` is required for optional relationships** — there is no meaningful "empty" integer to store in the column.

### DateTimeField / DateField
```python
# Optional date
models.DateTimeField(null=True, blank=True)

# Required date
models.DateTimeField()
```

Date fields need `null=True` for optional values — there is no meaningful "empty date" string.

### ManyToManyField
```python
models.ManyToManyField(Tag)           # optional by nature
models.ManyToManyField(Tag, blank=False)  # require at least one tag in forms
```

**`ManyToManyField` never uses `null=True`** — the relationship lives in a join table; empty just means no related objects.

---

## Summary Table

| Field Type | Optional Pattern | Required Pattern | Notes |
|---|---|---|---|
| `CharField` | `blank=True` | (no args) | Avoid `null=True` on text |
| `TextField` | `blank=True` | (no args) | Avoid `null=True` on text |
| `ForeignKey` | `null=True, blank=True` | (no args) | Need `null=True` for optional |
| `DateTimeField` | `null=True, blank=True` | (no args) | Need `null=True` for optional |
| `IntegerField` | `null=True, blank=True` | (no args) | Need `null=True` for optional |
| `ManyToManyField` | (implicit) | `blank=False` | Never use `null=True` |

---

## Key Pitfalls

1. **`null=True` on `CharField`** — creates two empty states (`NULL` and `""`)
2. **Forgetting `null=True` on optional `ForeignKey`** — causes database constraint errors at runtime
3. **`null=True` on `ManyToManyField`** — not supported, raises errors
4. **Mixing up form validation vs database constraints** — `blank=True` does not affect the database at all

---

## Quick Decision Tree

1. **Text field?** → `blank=True` only (never `null=True`)
2. **Relationship or structured data (FK, Date, Integer)?** → `null=True, blank=True` for optional
3. **ManyToManyField?** → omit both for optional; add `blank=False` to require at least one
4. **Required field?** → use neither

**Golden rule: `null=True` is a database concern; `blank=True` is a form/validation concern.**
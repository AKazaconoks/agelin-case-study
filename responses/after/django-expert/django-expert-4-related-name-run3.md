<!-- after / django-expert / django-expert-4-related-name / run 3 -->

**Duration**: 40.6s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here's the answer from the Django expert:

---

## What `related_name` does conceptually

The `related_name` argument defines the name Django uses for the **reverse relationship** from the target model back to the source model. When you create a `ForeignKey` or `ManyToManyField`, Django automatically creates a reverse relation on the target model, and `related_name` controls what that reverse relation is called.

## How it affects reverse relation access

In your example:

```python
class Map(models.Model):
    members = models.ManyToManyField(User, related_name='maps')
```

- **Forward relation**: `map_instance.members` (from `Map` → `User`)
- **Reverse relation**: `user_instance.maps` (from `User` → `Map`)

Without `related_name='maps'`, you'd access it as `user_instance.map_set` instead.

## Default behavior when `related_name` is not specified

Django auto-generates a reverse name using `<source_model_name>_set` (lowercase). So without `related_name`, the reverse would be `user_instance.map_set`.

## Practical code examples

**With `related_name`:**
```python
user = User.objects.get(username='john')
user.maps.all()    # All maps this user belongs to
user.maps.count()  # Count user's maps
```

**Without `related_name` (default):**
```python
user.map_set.all()    # Equivalent, but less readable
user.map_set.count()
```

## Edge cases

**Multiple FK/M2M to the same model** — you *must* use distinct `related_name` values to avoid clashes:
```python
class Project(models.Model):
    owner         = models.ForeignKey(User, related_name='owned_projects', on_delete=models.CASCADE)
    collaborators = models.ManyToManyField(User, related_name='collaborative_projects')
```

**Disabling the reverse relation** — use `related_name='+'`:
```python
class Log(models.Model):
    user = models.ForeignKey(User, related_name='+', on_delete=models.CASCADE)
    # user.log_set does NOT exist
```

**Abstract base models** — use `%(class)s` to avoid clashes across subclasses:
```python
class TimestampedModel(models.Model):
    created_by = models.ForeignKey(User, related_name='%(class)s_created', on_delete=models.CASCADE)
    class Meta:
        abstract = True

class Article(TimestampedModel): ...  # → user.article_created
class Comment(TimestampedModel): ...  # → user.comment_created
```

**QuerySet filtering via reverse relations:**
```python
# Find all users who have at least one map with "battle" in the name
User.objects.filter(maps__name__icontains='battle')

# Prefetch for performance
User.objects.prefetch_related('maps')
```

---

**Summary**: `related_name` lets you replace the default `<model>_set` accessor with a cleaner, more expressive name. It's required when you have multiple relations from one model to the same target — and `related_name='+'` lets you opt out of the reverse relation entirely.
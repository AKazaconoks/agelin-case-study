<!-- after / django-expert / django-expert-4-related-name / run 2 -->

**Duration**: 26.0s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
## What `related_name` Does

The `related_name` argument defines the name of the **reverse relation** from the related model back to the model that declares the relationship.

---

## In Your Example

```python
class Map(models.Model):
    members = models.ManyToManyField(User, related_name='maps')
```

- **Forward** (Map → User): `map_instance.members.all()` — all Users who are members of this Map
- **Reverse** (User → Map): `user_instance.maps.all()` — all Maps where this User is a member

Without `related_name='maps'`, Django would auto-generate the reverse accessor as `user.map_set.all()`.

---

## Default Reverse Accessor

When `related_name` is omitted, Django creates the reverse accessor using `<lowercase_model_name>_set`:

| Relation defined on | Auto-generated reverse |
|---|---|
| `Map.members = M2M(User)` | `user.map_set.all()` |
| `Post.author = FK(User)` | `user.post_set.all()` |

---

## Important Edge Cases

**Multiple FKs/M2Ms to the same model** — `related_name` is *required* to avoid clashes:
```python
class Article(models.Model):
    author = models.ForeignKey(User, related_name='authored_articles')
    editor = models.ForeignKey(User, related_name='edited_articles')
    # Without related_name, both would compete for 'user.article_set'
```

**Abstract base models** — use `%(class)s` interpolation so each subclass gets a unique name:
```python
class Timestamped(models.Model):
    created_by = models.ForeignKey(User, related_name='%(class)s_set')
    class Meta:
        abstract = True

class Post(Timestamped):    # → user.post_set
    pass
class Comment(Timestamped): # → user.comment_set
    pass
```

**Disabling the reverse relation entirely** — use `related_name='+'`:
```python
class LogEntry(models.Model):
    user = models.ForeignKey(User, related_name='+')
    # No reverse accessor created on User at all
```

---

In short, `related_name` gives you full control over the reverse-relation API, making traversal more readable (`user.maps` vs `user.map_set`) and preventing naming conflicts when multiple relationships point to the same model.
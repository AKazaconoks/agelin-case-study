<!-- before / django-expert / django-expert-4-related-name / run 2 -->

**Duration**: 41.0s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
## What is `related_name` and How Does it Work?

The `related_name` argument in Django's `ForeignKey` and `ManyToManyField` is used to specify the name of the **reverse relation** from the related model back to the model that defines the relationship.

---

## Understanding Reverse Relations

When you define a relationship field, Django automatically creates a reverse accessor on the related model. By default, it's named `<modelname>_set`.

### Without `related_name` (default behavior):
```python
class Map(db.Model):
    members = models.ManyToManyField(User)

user = User.objects.get(pk=1)
user_maps = user.map_set.all()  # Default reverse accessor
```

### With `related_name='maps'`:
```python
class Map(db.Model):
    members = models.ManyToManyField(User, related_name='maps')

user = User.objects.get(pk=1)
user_maps = user.maps.all()  # Custom reverse accessor
```

`related_name='maps'` tells Django: *"When traversing this relationship from a `User` instance, use the attribute name `maps` instead of the default `map_set`."*

---

## Forward vs. Reverse Relations

```python
# Forward relation (unchanged — defined on Map):
map_instance.members.all()

# Reverse relation (now named 'maps' instead of 'map_set'):
user.maps.all()
user.maps.add(map_instance)
user.maps.remove(map_instance)
```

---

## Why Use It?

**1. Readability** — `user.maps.all()` is more intuitive than `user.map_set.all()`

**2. Avoiding conflicts** — Essential when a model has multiple FK/M2M relations to the same target:
```python
class Map(models.Model):
    owner   = models.ForeignKey(User, on_delete=models.CASCADE, related_name='owned_maps')
    editors = models.ManyToManyField(User, related_name='editable_maps')

# Without related_name, both would clash as 'map_set' on User
user.owned_maps.all()
user.editable_maps.all()
```

**3. Works with `prefetch_related`**:
```python
users = User.objects.prefetch_related('maps')
```

---

## Gotchas & Best Practices

| Tip | Example |
|-----|---------|
| Use plural names for M2M | `related_name='maps'` |
| Use descriptive names for multiple FKs | `related_name='authored_articles'` vs `related_name='edited_articles'` |
| Disable reverse access entirely | `related_name='+'` (no reverse accessor is created) |
| Avoid names that clash with existing model attributes | Don't use `related_name='profile'` if `User` already has a `profile` attribute |

---

**In summary:** `related_name='maps'` in your example makes `user.maps.all()` the way to get all `Map` instances a given `User` belongs to — cleaner, more Pythonic, and conflict-free.
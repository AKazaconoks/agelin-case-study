<!-- after / django-expert / django-expert-4-related-name / run 1 -->

**Duration**: 40.8s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
## Understanding Django's `related_name` Parameter

### 1. What `related_name` Does Conceptually

The `related_name` parameter defines the name Django uses for the **reverse relationship** from the related model back to the model containing the field. When you create a `ForeignKey`, `OneToOneField`, or `ManyToManyField`, Django automatically creates a reverse accessor on the related model.

---

### 2. Default Behavior Without `related_name`

When `related_name` is not specified, Django defaults to **`{lowercase_model_name}_set`**:

```python
class Map(models.Model):
    members = models.ManyToManyField(User)  # No related_name

# Reverse access uses the default:
user = User.objects.get(id=1)
user.map_set.all()  # <-- Django's default
```

---

### 3. Using `related_name='maps'` in Practice

```python
class Map(models.Model):
    members = models.ManyToManyField(User, related_name='maps')
```

Now instead of `user.map_set.all()`, you write:

```python
user = User.objects.get(id=1)
user.maps.all()  # <-- cleaner, readable reverse access
```

You can also filter across the reverse relation:

```python
# Users who belong to maps with 'Project' in the name
User.objects.filter(maps__name__icontains='Project')
```

---

### 4. When You Must Customize `related_name`

The most important case: **multiple FK/M2M fields pointing to the same model**. Without custom `related_name`, Django raises a `SystemCheckError` because both reverse accessors would clash.

```python
class Project(models.Model):
    owner        = models.ForeignKey(User, on_delete=models.CASCADE,
                                     related_name='owned_projects')
    collaborators = models.ManyToManyField(User,
                                           related_name='collaborative_projects')
```

```python
user.owned_projects.all()         # Maps back via owner FK
user.collaborative_projects.all() # Maps back via collaborators M2M
```

---

### 5. Disable Reverse Access with `related_name='+'`

Use `'+'` when you never need to navigate backwards (e.g., an audit log):

```python
class LogEntry(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='+')
```

```python
user.logentry_set  # AttributeError — reverse accessor doesn't exist
log.user           # Forward access still works fine
```

---

### Quick Summary

| Scenario | Behavior |
|---|---|
| No `related_name` | Reverse accessor is `map_set` (model name + `_set`) |
| `related_name='maps'` | Reverse accessor is `maps` |
| Multiple relations to same model | **Must** set unique `related_name` on each, or Django errors |
| `related_name='+'` | Reverse accessor disabled entirely |
<!-- before / django-expert / django-expert-4-related-name / run 1 -->

**Duration**: 54.3s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the expert Django answer to your question:

---

## What is `related_name`?

The `related_name` argument on `ForeignKey`, `ManyToManyField`, and `OneToOneField` defines the **reverse accessor** — the name used to navigate the relationship from the *related* model back to the model that defines it.

---

## Default Behavior (Without `related_name`)

Without `related_name`, Django auto-generates a reverse accessor using the pattern `<model_name>_set`:

```python
class Map(models.Model):
    members = models.ManyToManyField(User)  # no related_name
```

You'd access a user's maps like this:

```python
user = User.objects.get(id=1)
user.map_set.all()  # Django's default reverse accessor
```

---

## Effect of `related_name='maps'`

```python
class Map(models.Model):
    members = models.ManyToManyField(User, related_name='maps')
```

Now instead of `user.map_set.all()`, you write:

```python
user = User.objects.get(id=1)
user.maps.all()  # clean, readable reverse accessor
```

---

## Why Customize `related_name`?

### 1. Avoiding Clashes (required when multiple FK/M2M to the same model)

```python
class Post(models.Model):
    author   = models.ForeignKey(User, on_delete=models.CASCADE,
                                 related_name='authored_posts')
    liked_by = models.ManyToManyField(User, related_name='liked_posts')
    # Without different related_names, both would try to create 'post_set' → ERROR
```

### 2. Readability

```python
team.players.all()      # clear
team.player_set.all()   # Django default — less idiomatic
```

### 3. Business Logic Clarity

```python
class Order(models.Model):
    customer = models.ForeignKey(User, on_delete=models.CASCADE,
                                 related_name='orders')

user.orders.filter(created_at__year=2024)  # reads like plain English
```

---

## Disabling the Reverse Relation with `'+'`

Use `related_name='+'` when you don't want a reverse accessor at all (e.g., audit/log tables):

```python
class LogEntry(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='+')
    # user.logentry_set does NOT exist — intentionally disabled
```

---

## Dynamic `related_name` for Abstract Models

If you define a FK in an abstract base class and multiple concrete models inherit it, use interpolation to avoid clashes:

```python
class BaseModel(models.Model):
    created_by = models.ForeignKey(
        User, on_delete=models.CASCADE,
        related_name='%(app_label)s_%(class)s_created'
    )
    class Meta:
        abstract = True

class Article(BaseModel): ...  # reverse: user.myapp_article_created
class Comment(BaseModel): ...  # reverse: user.myapp_comment_created
```

---

## Key Takeaways

| Scenario | What to do |
|---|---|
| Single relation to a model | Default `_set` is fine, but `related_name` improves readability |
| Multiple relations to the same model | **Must** use distinct `related_name` values |
| Utility/audit relation | Use `related_name='+'` to disable the reverse |
| Abstract base model with FK | Use `%(app_label)s_%(class)s_…` interpolation |
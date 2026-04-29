<!-- before / django-expert / django-expert-4-related-name / run 3 -->

**Duration**: 42.2s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the django-expert agent's answer:

---

## What is `related_name` in Django?

The `related_name` argument controls the name of the **reverse accessor** Django creates on the related model. When you define a relationship with `ForeignKey` or `ManyToManyField`, Django automatically creates a way to query the relationship from the "other side."

---

## The Effect of `related_name='maps'`

In your example:

```python
class Map(db.Model):
    members = models.ManyToManyField(User, related_name='maps',
                                     verbose_name=_('members'))
```

- `related_name='maps'` creates a `maps` accessor on the `User` model.
- **Forward access** (Map → Users): `map_instance.members.all()`
- **Reverse access** (User → Maps): `user_instance.maps.all()`

Without `related_name`, Django would default to `map_set` — so you'd write `user_instance.map_set.all()` instead.

---

## Practical Usage

```python
user = User.objects.get(username='john')
map_obj = Map.objects.get(name='Adventure Map')

# Forward: get all users in a map
map_obj.members.all()

# Reverse: get all maps a user belongs to
user.maps.all()
user.maps.filter(name__icontains='adventure')
user.maps.count()
```

---

## ForeignKey Works the Same Way

```python
class Book(models.Model):
    author = models.ForeignKey(Author, on_delete=models.CASCADE, related_name='books')

# Reverse access:
author.books.all()
author.books.create(title='New Book')
```

---

## Key Tips

**1. Avoid conflicts when you have multiple FKs to the same model** — without `related_name`, Django can't create two `user_set` accessors:

```python
class Message(models.Model):
    sender    = models.ForeignKey(User, related_name='sent_messages',     on_delete=models.CASCADE)
    recipient = models.ForeignKey(User, related_name='received_messages', on_delete=models.CASCADE)

user.sent_messages.all()
user.received_messages.all()
```

**2. Disable the reverse accessor entirely** with `related_name='+'`:

```python
class LogEntry(models.Model):
    user = models.ForeignKey(User, related_name='+', on_delete=models.CASCADE)
    # No reverse accessor is created on User
```

**3. Use `related_name` in ORM queries** (as a lookup field):

```python
# Users who belong to any map with "adventure" in the name
User.objects.filter(maps__name__icontains='adventure')

# Annotate each user with their map count
User.objects.annotate(map_count=Count('maps'))

# Prefetch for performance
User.objects.prefetch_related('maps')
```

---

**Summary:** `related_name` lets you control (or disable) the reverse relationship accessor on the target model. In your example, `related_name='maps'` means you can do `user.maps.all()` instead of the default `user.map_set.all()`.
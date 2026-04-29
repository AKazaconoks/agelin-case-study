<!-- after / django-expert / django-expert-3-select-vs-prefetch-related / run 2 -->

**Duration**: 59.4s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
## What "Joining in Python" Means

When Django does "joining in Python," it means Django fetches data from related tables in **separate SQL queries** and then **assembles the relationships in memory** using Python code — rather than relying on a SQL `JOIN` to connect the data at the database level.

Here's exactly what happens:

1. **First query**: Fetch the main objects
2. **Second query**: Fetch all related objects using an `IN` clause with IDs from step 1
3. **Python assembly**: Loop through the results and assign related objects to their parents in Python

---

## Concrete Example

```python
# models.py
class Author(models.Model):
    name = models.CharField(max_length=100)

class Book(models.Model):
    title = models.CharField(max_length=200)
    author = models.ForeignKey(Author, on_delete=models.CASCADE)

class Tag(models.Model):
    name = models.CharField(max_length=50)
    books = models.ManyToManyField(Book, related_name='tags')
```

### `select_related()` — one SQL JOIN

```python
books = Book.objects.select_related('author').all()
for book in books:
    print(f"{book.title} by {book.author.name}")
```

Generated SQL (**1 query**):
```sql
SELECT book.id, book.title, book.author_id,
       author.id, author.name
FROM book
INNER JOIN author ON book.author_id = author.id;
```

The relationship is resolved entirely at the database level.

---

### `prefetch_related()` — separate queries + Python joining

```python
books = Book.objects.prefetch_related('tags').all()
for book in books:
    print(f"{book.title}: {[t.name for t in book.tags.all()]}")
```

Generated SQL (**2 queries**):

```sql
-- Query 1
SELECT id, title, author_id FROM book;

-- Query 2
SELECT tag.id, tag.name, book_tags.book_id
FROM tag
INNER JOIN book_tags ON tag.id = book_tags.tag_id
WHERE book_tags.book_id IN (1, 2, 3, 4, 5);
```

**The Python joining step** (simplified Django internals):
```python
# Django builds a lookup dict and attaches results
book_map = {book.pk: book for book in books}
for row in tag_results:
    book_map[row['book_id']]._prefetched_tags.append(row)
```

Django takes the two flat result sets and stitches them together in memory.

---

## When to Use Each

| Scenario | Use |
|---|---|
| FK / one-to-one | `select_related` |
| Many-to-many | `prefetch_related` |
| Reverse FK (`author.book_set`) | `prefetch_related` |
| Chaining FK fields deeply | `select_related('author__publisher')` |
| Large result sets with few unique FKs | `prefetch_related` (avoids duplicating FK data) |

**Your rule of thumb is mostly correct**, with these nuances:

- `select_related` only works on FK and O2O — it **cannot** be used on M2M or reverse FKs (will raise an error)
- `prefetch_related` *can* be used on FKs too — useful when you have 10,000 books but only 50 unique authors (avoids duplicating author rows across 10,000 JOIN result rows)

---

## Advanced: The `Prefetch()` Object

For fine-grained control:

```python
from django.db.models import Prefetch

authors = Author.objects.prefetch_related(
    Prefetch(
        'book_set',
        queryset=Book.objects.filter(is_published=True).select_related('publisher'),
        to_attr='published_books'  # stored as list, not manager
    )
)

for author in authors:
    for book in author.published_books:
        print(f"{book.title} — {book.publisher.name}")
```

This lets you filter or annotate the prefetched queryset and nest `select_related` inside a `prefetch_related` for maximum efficiency.

---

## Summary

| | `select_related` | `prefetch_related` |
|---|---|---|
| SQL mechanism | `JOIN` | Separate queries + `IN (...)` |
| "Joining" happens in | The database | Python (in memory) |
| Works on | FK, O2O | M2M, reverse FK, FK |
| Query count | 1 | 2+ (one per relationship) |
| Best for | Single related object | Multiple related objects |
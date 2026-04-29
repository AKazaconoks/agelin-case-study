<!-- after / django-expert / django-expert-3-select-vs-prefetch-related / run 1 -->

**Duration**: 63.5s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 63.50s > 60s

---
Here is the django-expert's answer:

---

## Django `select_related()` vs `prefetch_related()`: SQL JOINs vs Python Joining

### The Core Difference

- **`select_related()`** — Uses a SQL JOIN to fetch related objects in a **single** database query.
- **`prefetch_related()`** — Makes **separate** queries, then combines the results **in Python memory**.

"Joining in Python" means Django fetches the main objects in one query, fetches related objects in a separate query (using `IN (id1, id2, ...)`), then stitches the two result sets together in your application process — instead of letting the database handle the join via SQL.

---

### Model Setup

```python
class Author(models.Model):
    name = models.CharField(max_length=100)

class Publisher(models.Model):
    name = models.CharField(max_length=100)

class Book(models.Model):
    title = models.CharField(max_length=200)
    author = models.ForeignKey(Author, on_delete=models.CASCADE)      # FK
    publisher = models.ForeignKey(Publisher, on_delete=models.CASCADE) # FK
    tags = models.ManyToManyField('Tag', blank=True)                   # M2M

class Tag(models.Model):
    name = models.CharField(max_length=50)
```

---

### `select_related()` — SQL JOIN (one round-trip)

```python
# Without select_related → N+1 problem
books = Book.objects.all()
for book in books:
    print(book.author.name)  # hits the DB once per book
```

SQL:
```sql
SELECT * FROM book;
SELECT * FROM author WHERE id = 1;
SELECT * FROM author WHERE id = 2;
-- ... one per book
```

```python
# With select_related → single JOIN
books = Book.objects.select_related('author').all()
for book in books:
    print(book.author.name)  # no extra queries
```

SQL:
```sql
SELECT book.*, author.*
FROM book
INNER JOIN author ON book.author_id = author.id;
```

---

### `prefetch_related()` — Separate queries + Python join

```python
# Without prefetch_related → N+1 problem
books = Book.objects.all()
for book in books:
    print([t.name for t in book.tags.all()])  # one query per book
```

```python
# With prefetch_related → 2 queries, joined in Python
books = Book.objects.prefetch_related('tags').all()
for book in books:
    print([t.name for t in book.tags.all()])  # no extra queries
```

SQL (2 queries):
```sql
-- Query 1
SELECT * FROM book;

-- Query 2
SELECT tag.*, book_tags.book_id
FROM tag
INNER JOIN book_tags ON tag.id = book_tags.tag_id
WHERE book_tags.book_id IN (1, 2, 3, ...);  -- all book IDs at once
```

After both queries, Django builds an in-memory dict `{book_id: [tag, tag, ...]}` and populates the cache on each `Book` instance. Accessing `book.tags.all()` reads from that cache — no SQL.

---

### When to use each

| Relationship | Method | Why |
|---|---|---|
| `ForeignKey` (many-to-one) | `select_related` | 1 query, 1 JOIN |
| `OneToOneField` | `select_related` | Same as above |
| `ManyToManyField` | `prefetch_related` | SQL JOIN here causes row duplication; 2 clean queries are better |
| Reverse FK (`book_set`) | `prefetch_related` | Same — returns a collection |
| `GenericRelatedObjectManager` | `prefetch_related` | Only option |

Your intuition is **correct** — FK → `select_related`, M2M → `prefetch_related`. But the real rule is:

- Single related object → `select_related`
- Collection of related objects → `prefetch_related`

---

### Caveats

**`select_related` cannot be used on M2M:**
```python
Book.objects.select_related('tags')  # raises FieldError
```

**Combine them freely:**
```python
# 2 queries total: 1 JOIN for author/publisher, 1 prefetch for tags
books = (
    Book.objects
    .select_related('author', 'publisher')
    .prefetch_related('tags')
)
```

**`prefetch_related` on a FK works, but is less efficient than `select_related`:**
```python
Book.objects.prefetch_related('author')  # works, but 2 queries instead of 1
Book.objects.select_related('author')    # better — 1 query
```

**`select_related` can produce large result sets on high-fanout joins** (e.g., a book with 500 tags would return 500 nearly-identical rows if you could use it on M2M). `prefetch_related` avoids this by keeping queries lean and doing the assembly in memory.

---

### Query count summary

```python
# 100 books, each with 1 author and ~5 tags
Book.objects.all()                                          # 201 queries (N+1 × 2)
Book.objects.select_related('author').prefetch_related('tags')  # 2 queries ✓
Book.objects.prefetch_related('author', 'tags')             # 3 queries (acceptable)
```
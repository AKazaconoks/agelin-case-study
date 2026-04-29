<!-- before / laravel-specialist / laravel-specialist-1-eloquent-has-with-wherehas / run 1 -->

**Duration**: 54.7s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the full answer from the Laravel specialist:

---

## Setup

```php
class User extends Model
{
    public function posts(): HasMany
    {
        return $this->hasMany(Post::class);
    }
}
```

---

## 1. `with()` — Eager Loading

`with()` is a **performance directive**, not a filter. It pre-fetches related records in a second query and maps them onto each model in memory, eliminating the N+1 problem.

```php
$users = User::with('posts')->get();
```

Generates exactly **2 queries**:

```sql
SELECT * FROM users;
SELECT * FROM posts WHERE user_id IN (1, 2, 3, ...);
```

**Without it** — the N+1 problem:

```php
$users = User::all(); // 1 query

foreach ($users as $user) {
    echo $user->posts->count(); // 1 query per user → 501 queries for 500 users
}
```

**Use when:** you know you'll access the relationship data on the results.

---

## 2. `has()` — Existence Filtering

`has()` **filters the parent query** to only return records that have at least one related record. It does not load that data.

```php
$users = User::has('posts')->get();
```

```sql
SELECT * FROM users
WHERE EXISTS (
    SELECT 1 FROM posts WHERE posts.user_id = users.id
);
```

You can also threshold it:

```php
User::has('posts', '>=', 5)->get(); // users with 5+ posts
```

**Use when:** you want to filter which users are returned based purely on whether the relationship exists — but don't need the related data.

---

## 3. `whereHas()` — Constrained Existence Filtering

`whereHas()` is `has()` with a condition callback. It filters parent records where the related records match additional criteria.

```php
$users = User::whereHas('posts', function ($query) {
    $query->where('published', true);
})->get();
```

```sql
SELECT * FROM users
WHERE EXISTS (
    SELECT 1 FROM posts
    WHERE posts.user_id = users.id
      AND posts.published = 1
);
```

**Use when:** you need to filter users based on properties of their posts.

---

## Side-by-Side Comparison

| | `with()` | `has()` | `whereHas()` |
|---|---|---|---|
| Filters parent query | No | Yes | Yes |
| Loads related data | **Yes** | No | No |
| Accepts conditions on related | Via `withWhereHas` | No | **Yes** |
| Queries generated | 2 | 1 | 1 |
| Solves N+1 | **Yes** | N/A | N/A |

---

## Common Combination: Filter AND Load

```php
$users = User::whereHas('posts', fn($q) => $q->where('published', true))
             ->with(['posts' => fn($q) => $q->where('published', true)])
             ->get();
```

Or using Laravel 9+'s shorthand:

```php
$users = User::withWhereHas('posts', fn($q) => $q->where('published', true))->get();
```

This both *filters* users to those with published posts, and *loads* only those published posts — in 2 queries total.

---

## Decision Guide

1. **Do I need to access the related data?** → add `with()`
2. **Do I need to filter which users are returned?** → use `has()` or `whereHas()`
3. **Does that filter require conditions on the posts?** → `whereHas()`; otherwise `has()`

**Performance note:** `whereHas()` uses a correlated subquery — ensure `posts.user_id` is indexed (Laravel's `foreignId()->constrained()` does this automatically). For very high-volume queries, consider `withCount()` or a denormalized counter column instead.
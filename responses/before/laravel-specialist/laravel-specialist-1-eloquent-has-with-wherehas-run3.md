<!-- before / laravel-specialist / laravel-specialist-1-eloquent-has-with-wherehas / run 3 -->

**Duration**: 72.3s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 72.28s > 60s

---
Here is the full answer from the Laravel specialist:

---

## The Setup

Assume the following models throughout all examples:

```php
// app/Models/User.php
class User extends Model
{
    public function posts(): HasMany
    {
        return $this->hasMany(Post::class);
    }
}

// app/Models/Post.php
class Post extends Model
{
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
```

---

## 1. `with()` — Eager Loading (Solving the N+1 Problem)

`with()` is purely about **performance**. It does not filter which users are returned. It tells Eloquent to pre-load a relationship's data in a second query upfront, so that accessing `$user->posts` inside a loop fires no additional queries.

**The N+1 problem (without `with()`):**

```php
// BAD: 1 query to get users, then 1 query PER user to get their posts
$users = User::all(); // Query 1: SELECT * FROM users

foreach ($users as $user) {
    echo $user->posts->count(); // Query 2, 3, 4... N+1
}
// 100 users = 101 queries
```

**With eager loading:**

```php
// GOOD: exactly 2 queries total, regardless of how many users there are
$users = User::with('posts')->get();
// Query 1: SELECT * FROM users
// Query 2: SELECT * FROM posts WHERE posts.user_id IN (1, 2, 3, ...)

foreach ($users as $user) {
    echo $user->posts->count(); // No additional queries
}
```

You can also constrain what gets eager loaded — but note this still returns **all users**, even those with zero matching posts:

```php
$users = User::with(['posts' => function ($query) {
    $query->where('status', 'published')->orderBy('created_at', 'desc');
}])->get();
```

---

## 2. `has()` — Filter Parents by Relationship Existence

`has()` is a **filter on the parent model**. It returns only users who have at least one related post. It does **not** load the posts — it uses a `WHERE EXISTS` under the hood.

```php
// Only users who have at least 1 post
$users = User::has('posts')->get();

// Only users who have 3 or more posts
$users = User::has('posts', '>=', 3)->get();

// Only users who have NO posts
$users = User::doesntHave('posts')->get();
```

**SQL generated:**

```sql
SELECT * FROM users
WHERE EXISTS (
    SELECT * FROM posts WHERE posts.user_id = users.id
);
```

---

## 3. `whereHas()` — Filter Parents by Relationship Conditions

`whereHas()` is like `has()` but lets you add conditions to the related model. Only parent records whose related models satisfy the closure are returned.

```php
// Only users who have at least one published post
$users = User::whereHas('posts', function ($query) {
    $query->where('status', 'published');
})->get();

// With a minimum count
$users = User::whereHas('posts', function ($query) {
    $query->where('status', 'published');
}, '>=', 2)->get();
```

**SQL generated:**

```sql
SELECT * FROM users
WHERE EXISTS (
    SELECT * FROM posts
    WHERE posts.user_id = users.id
    AND posts.status = 'published'
);
```

---

## 4. Combining `with()` and `whereHas()`

This is where many developers get tripped up. **`whereHas()` does not load data** — if you also need the relationship data, you must chain `with()`:

```php
// WRONG assumption: posts are NOT loaded, N+1 still happens
$users = User::whereHas('posts', fn($q) => $q->where('status', 'published'))->get();

// CORRECT: filter users AND eager load their posts
$users = User::whereHas('posts', function ($query) {
        $query->where('status', 'published');
    })
    ->with(['posts' => function ($query) {
        $query->where('status', 'published');
    }])
    ->get();
```

**Laravel 9+ shorthand — `withWhereHas()`** applies the same constraint to both filtering and loading in one call:

```php
$users = User::withWhereHas('posts', function ($query) {
    $query->where('status', 'published');
})->get();
```

---

## Quick Reference

| Method | Filters parents? | Loads relationship data? | Solves N+1? | Primary use case |
|---|---|---|---|---|
| `with()` | No | Yes | Yes | Load related data efficiently |
| `has()` | Yes (existence) | No | No | Filter parents by relationship count |
| `whereHas()` | Yes (with conditions) | No | No | Filter parents by related model attributes |
| `withWhereHas()` | Yes (with conditions) | Yes | Yes | Filter and load with same constraint |

---

## Practical Real-World Example

```php
// Active users with published posts, eager loaded with comment counts
$users = User::query()
    ->where('status', 'active')
    ->whereHas('posts', function ($query) {
        $query->where('status', 'published');
    })
    ->with(['posts' => function ($query) {
        $query
            ->where('status', 'published')
            ->withCount('comments')
            ->orderBy('created_at', 'desc');
    }])
    ->paginate(20);

// Zero N+1 queries — exactly 3 queries total
foreach ($users as $user) {
    foreach ($user->posts as $post) {
        echo "{$post->title} has {$post->comments_count} comments";
    }
}
```

---

**Rule of thumb:**
- Use `with()` whenever you'll loop over related data.
- Use `has()` / `whereHas()` to narrow down which parent records to return.
- Combine them when you need both filtering *and* efficient data loading.
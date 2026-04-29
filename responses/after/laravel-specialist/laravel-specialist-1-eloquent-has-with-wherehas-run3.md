<!-- after / laravel-specialist / laravel-specialist-1-eloquent-has-with-wherehas / run 3 -->

**Duration**: 55.1s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here's the full answer from the Laravel specialist:

---

## `with()`, `has()`, and `whereHas()` in Laravel Eloquent

These three methods all involve relationships, but they serve completely different purposes. The short version: **`with()` is about *loading* related data, while `has()` and `whereHas()` are about *filtering* based on related data.**

---

### The Setup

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

### The N+1 Problem (why `with()` exists)

```php
$users = User::all(); // 1 query: SELECT * FROM users

foreach ($users as $user) {
    echo $user->posts->count(); // 1 query PER user!
}
// Total: 1 + 100 = 101 queries
```

With 1,000 users, that's 1,001 queries. This is the **N+1 problem**.

---

### `with()` — Eager Loading

`with()` loads a relationship upfront in a second bulk query, instead of lazily one-at-a-time.

```php
$users = User::with('posts')->get();
// Query 1: SELECT * FROM users
// Query 2: SELECT * FROM posts WHERE user_id IN (1, 2, 3, ..., 100)

foreach ($users as $user) {
    echo $user->posts->count(); // No extra queries — already in memory
}
// Total: always 2 queries
```

**Key characteristics:**
- Does **not** filter which users are returned — users with zero posts still appear.
- Only affects how related data is loaded (two separate SELECTs, not a JOIN).
- Solves the N+1 problem.

**Constrained eager loading** (filter what gets loaded, not who's returned):

```php
// Returns ALL users, but only loads their published posts
User::with(['posts' => function ($query) {
    $query->where('status', 'published');
}])->get();
```

---

### `has()` — Filter by Relationship Existence

`has()` filters the parent model based on whether the relationship exists at all. It does **not** load the related data.

```php
// Only users who have AT LEAST ONE post
$users = User::has('posts')->get();
```

Approximate SQL:
```sql
SELECT * FROM users
WHERE EXISTS (SELECT 1 FROM posts WHERE posts.user_id = users.id)
```

```php
// Only users with 5 or more posts
User::has('posts', '>=', 5)->get();
```

**Key characteristics:**
- Filters the result set — users without posts are excluded.
- Does **not** load posts onto the returned models.

---

### `whereHas()` — Filter by Relationship with Conditions

`whereHas()` extends `has()` by letting you add constraints inside the relationship subquery.

```php
// Only users who have at least one published post
$users = User::whereHas('posts', function ($query) {
    $query->where('status', 'published');
})->get();
```

Approximate SQL:
```sql
SELECT * FROM users
WHERE EXISTS (
    SELECT 1 FROM posts
    WHERE posts.user_id = users.id AND posts.status = 'published'
)
```

```php
// Users who have NO published posts
User::whereDoesntHave('posts', function ($query) {
    $query->where('status', 'published');
})->get();
```

**Key characteristics:**
- Filters the result set based on related records matching your closure.
- Tests *existence*, not what gets loaded — a user with 1 published post out of 10 drafts IS returned.
- Does **not** eager-load the relationship.

---

### Combining `with()` and `whereHas()` — The Common Pattern

These are orthogonal concerns and are combined constantly:

```php
$users = User::whereHas('posts', function ($query) {
        $query->where('status', 'published'); // Filter: only users WITH published posts
    })
    ->with(['posts' => function ($query) {
        $query->where('status', 'published'); // Load: only their published posts
    }])
    ->get();
```

Note that you write the condition twice — this is intentional. The `whereHas` closure runs in a subquery on `users`; the `with` closure runs in the eager-load query on `posts`. They are separate SQL statements.

---

### Side-by-Side Comparison

| | `with()` | `has()` | `whereHas()` |
|---|---|---|---|
| **Purpose** | Eager-load related data | Filter by relationship existence | Filter by relationship with conditions |
| **Affects result set?** | No | Yes | Yes |
| **Loads related models?** | Yes | No | No |
| **Solves N+1?** | Yes | No | No |
| **Accepts a condition closure?** | Yes (constrains what loads) | No (count only) | Yes (constrains the existence check) |

---

### Quick Decision Guide

- Display post data in a loop → `with('posts')`
- Only users who have posts, don't need to display them → `has('posts')`
- Only users who have *published* posts → `whereHas('posts', fn($q) => $q->where('status', 'published'))`
- Users who have published posts AND you want to display them → combine both
- Users with no posts at all → `doesntHave('posts')`

**Rule of thumb: `with()` is a performance tool; `has()` and `whereHas()` are filtering tools.**
<!-- before / laravel-specialist / laravel-specialist-1-eloquent-has-with-wherehas / run 2 -->

**Duration**: 76.2s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 76.23s > 60s

---
Here's the comprehensive answer from the Laravel specialist:

---

## The Setup

Assume you have these two models:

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

`with()` tells Eloquent to load a related model's data alongside the main query. It does **not** filter which parent records are returned — it only controls how the related data is fetched.

### The N+1 Problem (without `with()`)

```php
// BAD — triggers the N+1 problem
$users = User::all(); // 1 query: SELECT * FROM users

foreach ($users as $user) {
    // 1 additional query PER user: SELECT * FROM posts WHERE user_id = ?
    echo $user->posts->count();
}
// Total: 1 + N queries (e.g., 1 + 100 = 101 queries for 100 users)
```

### The fix — using `with()`

```php
// GOOD — eager loading solves N+1
$users = User::with('posts')->get();
// Query 1: SELECT * FROM users
// Query 2: SELECT * FROM posts WHERE user_id IN (1, 2, 3, ...)

foreach ($users as $user) {
    // No additional query — data is already in memory
    echo $user->posts->count();
}
// Total: always exactly 2 queries, regardless of how many users exist
```

### Key characteristics of `with()`

- Returns **all** parent records (users with AND without posts)
- Runs exactly **2 queries**
- Does **not** filter — it only optimises how data is loaded

```php
// Eager load multiple relations at once
$users = User::with(['posts', 'profile', 'roles'])->get();

// Eager load nested relations
$users = User::with('posts.comments')->get();

// Eager load with constraints
$users = User::with(['posts' => function ($query) {
    $query->where('published', true)->orderBy('created_at', 'desc');
}])->get();

// Eager load specific columns only (always include the foreign key!)
$users = User::with('posts:id,user_id,title')->get();
```

---

## 2. `has()` — Filter by Relation Existence

`has()` filters the **parent** records based on whether a related record **exists**. It does **not** load the posts — it only uses the relationship as a filter condition.

```php
// Returns ONLY users who have at least one post
$users = User::has('posts')->get();
// SELECT * FROM users WHERE EXISTS (
//     SELECT * FROM posts WHERE posts.user_id = users.id
// )

// Users who have written at least 5 posts
$users = User::has('posts', '>=', 5)->get();

// Users who have NO posts at all (inverse)
$users = User::doesntHave('posts')->get();

// Nested relation existence
$users = User::has('posts.comments')->get();
```

---

## 3. `whereHas()` — Filter by Relation with Conditions

`whereHas()` is like `has()` but gives you a callback to add constraints **on the related model's columns**.

```php
// Returns only users who have at least one PUBLISHED post
$users = User::whereHas('posts', function ($query) {
    $query->where('published', true);
})->get();
// SELECT * FROM users WHERE EXISTS (
//     SELECT * FROM posts
//     WHERE posts.user_id = users.id
//     AND posts.published = 1
// )

// Users who have at least 3 published posts
$users = User::whereHas('posts', function ($query) {
    $query->where('published', true);
}, '>=', 3)->get();

// Inverse — users who have NO published posts
$users = User::whereDoesntHave('posts', function ($query) {
    $query->where('published', true);
})->get();
```

### Critical: `whereHas()` does NOT load data

This is the most common mistake. If you need to display the posts, you must also chain `with()`:

```php
// WRONG — whereHas doesn't load the relation, N+1 still happens
$users = User::whereHas('posts', fn($q) => $q->where('published', true))->get();
foreach ($users as $user) {
    echo $user->posts->count(); // triggers a new query per user!
}

// CORRECT — filter with whereHas, eager load with with()
$users = User::whereHas('posts', fn($q) => $q->where('published', true))
    ->with(['posts' => fn($q) => $q->where('published', true)])
    ->get();

// Laravel 9+ shorthand — withWhereHas() does both at once
$users = User::withWhereHas('posts', fn($q) => $q->where('published', true))->get();
```

---

## 4. Side-by-Side Comparison

| Feature | `with()` | `has()` | `whereHas()` |
|---|---|---|---|
| **Purpose** | Eager load related data | Filter by relation existence | Filter by relation with conditions |
| **Filters parent records?** | No | Yes | Yes |
| **Loads related records?** | Yes | No | No |
| **Accepts a query callback?** | Yes (optional) | No | Yes (required) |
| **Accepts a count threshold?** | No | Yes | Yes |
| **Solves N+1?** | Yes | N/A | N/A |
| **Number of SQL queries** | 2 | 1 | 1 |

---

## 5. Decision Guide

```
Do I need the related records available in my view/code?
    YES → use with()

Do I need to filter parents based on whether related records exist?
    YES, with column conditions → use whereHas()
    YES, just existence (or a count) → use has()

Do I need BOTH (filter AND load)?
    → Combine with() + whereHas()
    → Or use withWhereHas() in Laravel 9+
```

---

## 6. Real-World Example

```php
// Blog dashboard: show active authors (with published posts), display their posts

$authors = User::query()
    ->whereHas('posts', fn($q) => $q->where('published', true))  // filter
    ->with(['posts' => fn($q) => $q->where('published', true)->orderBy('created_at', 'desc')]) // load
    ->withCount(['posts' => fn($q) => $q->where('published', true)]) // count badge
    ->orderBy('name')
    ->paginate(20);
```

---

## Summary

- **`with()`** — performance tool; batch-loads related data to prevent N+1. Never filters.
- **`has()`** — filtering tool; returns only parents where the relation exists (optionally at a minimum count). Never loads data.
- **`whereHas()`** — filtering with conditions; like `has()` but lets you inspect the related record's columns. Never loads data.

The key insight: `whereHas()` and `with()` solve completely different problems, and in real applications you will frequently need **both together**.
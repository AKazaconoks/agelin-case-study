<!-- after / laravel-specialist / laravel-specialist-1-eloquent-has-with-wherehas / run 1 -->

**Duration**: 49.3s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
## Eloquent `with()`, `has()`, and `whereHas()` — A Complete Guide

These three methods are often confused because they all involve relationships, but they serve completely different purposes. The short version: `with()` is about *loading* related data efficiently; `has()` and `whereHas()` are about *filtering* based on whether related data exists.

---

### The Setup

```php
// User model
class User extends Model
{
    public function posts(): HasMany
    {
        return $this->hasMany(Post::class);
    }
}

// Post model
class Post extends Model
{
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
```

---

### 1. `with()` — Eager Loading (Solving the N+1 Problem)

`with()` tells Eloquent to load a relationship *alongside* the main query in a second bulk query. It does not filter results — it only controls which related records get loaded into memory.

**The N+1 Problem (without `with()`):**

```php
$users = User::all(); // Query 1: SELECT * FROM users

foreach ($users as $user) {
    echo $user->posts->count(); // Query per user: SELECT * FROM posts WHERE user_id = ?
}
// If you have 100 users → 101 queries. That is the N+1 problem.
```

**The fix — eager loading with `with()`:**

```php
$users = User::with('posts')->get();
// Query 1: SELECT * FROM users
// Query 2: SELECT * FROM posts WHERE user_id IN (1, 2, 3, ...)

foreach ($users as $user) {
    echo $user->posts->count(); // No query — data is already in memory.
}
// Always exactly 2 queries, regardless of how many users there are.
```

**Key facts about `with()`:**
- Does **not** filter which `User` records are returned. A user with zero posts is still included.
- You can constrain which related records are loaded using a closure:
  ```php
  User::with(['posts' => function ($query) {
      $query->where('published', true)->orderBy('created_at', 'desc');
  }])->get();
  ```
- You can eager-load multiple and nested relationships:
  ```php
  User::with(['posts', 'posts.comments', 'profile'])->get();
  ```

---

### 2. `has()` — Filter Parents by Relationship Existence

`has()` filters the *parent* query (users) to only return records that have at least one matching related record. It does **not** load the relationship data — it just uses the relationship as a condition.

```php
$users = User::has('posts')->get();
// SELECT * FROM users WHERE EXISTS (
//     SELECT * FROM posts WHERE posts.user_id = users.id
// )
// Returns only users who have written at least one post.
// The $user->posts property is NOT loaded — accessing it would trigger a new query.
```

You can also pass a count and operator:

```php
// Users with 3 or more posts
User::has('posts', '>=', 3)->get();
// SELECT * FROM users WHERE (
//     SELECT COUNT(*) FROM posts WHERE posts.user_id = users.id
// ) >= 3
```

**Practical use case:** Show a list of "active authors" — only users who have contributed something.

```php
$activeAuthors = User::has('posts')->paginate(20);
```

---

### 3. `whereHas()` — Filter Parents by Related Record Conditions

`whereHas()` is `has()` with a callback. Instead of just checking for existence, you add constraints on the *related* records' columns. Only parents whose related records match the callback conditions are returned.

```php
$users = User::whereHas('posts', function ($query) {
    $query->where('published', true);
})->get();

// SELECT * FROM users WHERE EXISTS (
//     SELECT * FROM posts
//     WHERE posts.user_id = users.id
//     AND posts.published = 1
// )
// Returns only users who have at least one *published* post.
```

A more targeted example — find users who have posted within the last 30 days:

```php
$recentAuthors = User::whereHas('posts', function ($query) {
    $query->where('created_at', '>=', now()->subDays(30));
})->get();
```

You can also chain multiple `whereHas()` calls:

```php
User::whereHas('posts', function ($query) {
    $query->where('published', true);
})->whereHas('profile', function ($query) {
    $query->where('verified', true);
})->get();
// Only users who have a published post AND a verified profile.
```

---

### 4. Combining `with()` + `whereHas()`

This is the most common real-world pattern, and where the confusion usually peaks. Remember the rule:

> `whereHas()` filters *which users* come back. `with()` controls *what data* is loaded on those users. They are independent operations.

A constraint in `whereHas()` does **not** automatically carry over to `with()`.

```php
// WRONG assumption: this does NOT restrict which posts are loaded onto each user.
// It only restricts which users are returned.
$users = User::whereHas('posts', function ($query) {
    $query->where('published', true);
})->with('posts')->get();

// Each returned user still has ALL their posts loaded, not just the published ones.
```

If you want both — filter users *and* only load matching posts — you must repeat the constraint in the `with()` closure:

```php
$users = User::whereHas('posts', function ($query) {
        $query->where('published', true);
    })
    ->with(['posts' => function ($query) {
        $query->where('published', true);
    }])
    ->get();
```

To avoid repeating yourself, extract the closure:

```php
$publishedPosts = fn ($query) => $query->where('published', true);

$users = User::whereHas('posts', $publishedPosts)
    ->with(['posts' => $publishedPosts])
    ->get();
```

---

### Quick Reference

| Method | Filters parent? | Loads relationship? | Use when... |
|---|---|---|---|
| `with('posts')` | No | Yes (eager) | You need to *access* posts and want to avoid N+1 |
| `has('posts')` | Yes (existence) | No | You want only users *who have* posts |
| `whereHas('posts', fn)` | Yes (with condition) | No | You want only users *whose posts match a condition* |
| `with()` + `whereHas()` | Yes | Yes | You want to filter users AND access their posts efficiently |

---

### One Final Gotcha

`has()` and `whereHas()` generate an `EXISTS` subquery (or a `COUNT` subquery for the operator variant). On very large tables these can be slow without proper indexes. Always ensure `posts.user_id` is indexed — Laravel's `foreignId()` migration helper does this automatically:

```php
// In your migration:
$table->foreignId('user_id')->constrained()->cascadeOnDelete();
// This creates an index on user_id automatically.
```

If `whereHas()` becomes a bottleneck on millions of rows, consider a join-based approach or using `withCount()` as a faster alternative for existence checks.
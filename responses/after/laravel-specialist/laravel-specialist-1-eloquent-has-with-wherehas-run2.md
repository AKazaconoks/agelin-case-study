<!-- after / laravel-specialist / laravel-specialist-1-eloquent-has-with-wherehas / run 2 -->

**Duration**: 40.3s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the full answer from the Laravel specialist:

---

## `with()`, `has()`, and `whereHas()` in Laravel Eloquent

These three methods all involve relationships but solve completely different problems.

---

### 1. `with()` — Eager Loading (solves the N+1 problem)

`with()` loads a relationship's records in a **second query upfront**, so you don't fire a new query for every row in a loop.

**Without `with()` — the N+1 problem:**
```php
$users = User::all(); // 1 query: SELECT * FROM users

foreach ($users as $user) {
    echo $user->posts->count(); // 1 query PER user: SELECT * FROM posts WHERE user_id = ?
}
// 100 users = 101 queries total
```

**With `with()` — 2 queries total, regardless of row count:**
```php
$users = User::with('posts')->get();
// Query 1: SELECT * FROM users
// Query 2: SELECT * FROM posts WHERE user_id IN (1, 2, 3, ...)

foreach ($users as $user) {
    echo $user->posts->count(); // no query — already in memory
}
```

**Key point:** `with()` does **not** filter which users are returned. A user with zero posts is still included; their `posts` collection is simply an empty array. `with()` is purely about performance.

---

### 2. `has()` — Filter parents by relationship existence

`has()` filters the **parent** model's result set to only those that have at least one related record. It adds an `EXISTS` subquery. It does **not** load the related records.

```php
// Only users who have written at least one post
$users = User::has('posts')->get();
// SELECT * FROM users WHERE EXISTS (
//     SELECT 1 FROM posts WHERE posts.user_id = users.id
// )
```

You can also pass a count constraint:

```php
User::has('posts', '>=', 5)->get(); // users with 5 or more posts
```

**`has()` vs `with()` in one line:** `with()` loads data; `has()` filters rows. Neither implies the other.

---

### 3. `whereHas()` — Filter parents by relationship existence **with conditions**

`whereHas()` is `has()` plus a closure that constrains the related table before checking existence.

```php
// Only users who have at least one published post containing "Laravel"
$users = User::whereHas('posts', function ($query) {
    $query->where('status', 'published')
          ->where('title', 'like', '%Laravel%');
})->get();
```

This **filters users** — it does not load the posts. Combine with `with()` if you also want posts in memory.

---

### 4. Practical example combining all three

```php
// "Give me users who have at least one published post,
//  and eager-load only their published posts."

$users = User::whereHas('posts', function ($query) {
            $query->where('status', 'published');
        })
        ->with(['posts' => function ($query) {
            $query->where('status', 'published');
        }])
        ->get();
```

The `whereHas` and the constrained `with()` carry the same closure **independently** — this is intentional:
- `whereHas(...)` controls **which users** come back.
- `with([...])` controls **which posts** are loaded into memory for those users.

---

### 5. Summary

| Method | Filters parent rows? | Loads relation into memory? | Typical purpose |
|---|---|---|---|
| `with('posts')` | No | Yes (all related rows) | Prevent N+1; display related data |
| `with(['posts' => fn])` | No | Yes (matching rows only) | Prevent N+1; load a subset |
| `has('posts')` | Yes (existence only) | No | "Give me users who have posts" |
| `has('posts', '>=', 3)` | Yes (count threshold) | No | "Give me prolific authors" |
| `whereHas('posts', fn)` | Yes (with conditions) | No | "Give me users whose posts match X" |

**Rule of thumb:**
- Displaying related data in a loop? Always use `with()`.
- Restricting which parents appear? Use `has()` or `whereHas()`.
- Need both? Combine them — they are fully composable and independent.

---

**One gotcha:** a constrained `with(['posts' => fn])` does **not** imply `whereHas`. Users who pass the `whereHas` filter but whose posts all fail the `with` constraint will still appear in the result with an empty `posts` collection. Always pair both when you need filtering at the row level *and* eager loading at the display level.
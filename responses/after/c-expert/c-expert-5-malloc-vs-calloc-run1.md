<!-- after / c-expert / c-expert-5-malloc-vs-calloc / run 1 -->

**Duration**: 43.0s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here's the expert breakdown of `malloc` vs `calloc`:

---

## Functional Differences

**`malloc(MAXELEMS * sizeof(char *))`:**
- Allocates memory containing **uninitialized garbage**
- Single size argument — you compute `count * size` yourself
- **No overflow protection** — if `MAXELEMS * sizeof(char*)` wraps around, you get undefined behavior

**`calloc(MAXELEMS, sizeof(char*))`:**
- Allocates memory that is **zero-initialized**
- Two arguments (count and element size)
- **Built-in overflow checking** — returns `NULL` if `count * size` would overflow

---

## Performance

- `calloc` has overhead from zeroing, but the OS often provides pre-zeroed pages, making it faster than `malloc + memset` for large allocations
- `malloc` is faster when you'll immediately overwrite the memory anyway

---

## When to Use Each

### Use `calloc` when:
```c
// 1. You need zero-initialized pointers (critical for correctness)
struct node **hash_table = calloc(BUCKET_COUNT, sizeof(struct node*));

// 2. Size comes from user/external input — overflow protection matters
size_t user_count = get_user_input();
struct user *users = calloc(user_count, sizeof(struct user));
if (!users) { /* correctly handles overflow */ }

// 3. Security-sensitive buffers (avoid information leaks)
char *password_buffer = calloc(MAX_PASSWORD_LEN, sizeof(char));
```

### Use `malloc` when:
```c
// 1. You'll immediately overwrite the memory
char *buffer = malloc(BUFFER_SIZE);
fread(buffer, 1, BUFFER_SIZE, file);  // zeroing first would be wasted work

// 2. realloc — new space isn't zeroed regardless
buffer = realloc(buffer, new_size);
```

---

## Portability Gotchas

- **NULL pointer representation:** `calloc` guarantees null pointers, but technically a null pointer's bit pattern may not be all-zeros on exotic platforms. In practice, virtually every real-world platform uses all-zeros for `NULL`.
- **Floating-point zero:** All-bits-zero may not represent `+0.0` on non-IEEE-754 platforms (extremely rare today). Don't rely on `calloc` to initialize `double` arrays to mathematical zero on such systems.

---

## Bottom Line

| Concern | Winner |
|---|---|
| Zero-initialization needed | `calloc` |
| Overflow safety (external sizes) | `calloc` |
| Performance (overwriting immediately) | `malloc` |
| Code clarity (element × size) | `calloc` |

Always check the return value of both — they both return `NULL` on failure.
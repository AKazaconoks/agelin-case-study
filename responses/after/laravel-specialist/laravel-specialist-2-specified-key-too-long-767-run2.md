<!-- after / laravel-specialist / laravel-specialist-2-specified-key-too-long-767 / run 2 -->

**Duration**: 36.8s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
## SQLSTATE[42000]: Specified key was too long; max key length is 767 bytes

### Root Cause

This error occurs due to a mismatch between Laravel 5.4's default string column length and the maximum index key length supported by older MySQL/MariaDB versions.

**The specific conditions that trigger it:**

1. **MySQL older than 5.7.7** (or MariaDB older than 10.2.2) caps index key length at **767 bytes** via the default `innodb_large_prefix` setting.
2. Laravel 5.4 adopted **`utf8mb4`** as the default charset to support emoji and 4-byte Unicode. Each character now occupies **up to 4 bytes**, so a `VARCHAR(255)` index requires `255 × 4 = 1020 bytes` — well over the 767-byte limit.
3. The old `utf8` charset used 3 bytes/character (`255 × 3 = 765 bytes`), which just barely fit. The switch to `utf8mb4` broke existing setups.

---

### Fix 1 — Official Laravel Recommendation (Preferred)

In `AppServiceProvider::boot()`, set the default string length to **191 characters** — the largest value that fits within 767 bytes with `utf8mb4` (`191 × 4 = 764 bytes`):

```php
// app/Providers/AppServiceProvider.php

use Illuminate\Support\Facades\Schema;

public function boot()
{
    Schema::defaultStringLength(191);
}
```

Then re-run your migrations:

```bash
php artisan migrate:rollback && php artisan migrate
# or on a fresh install:
php artisan migrate:fresh
```

---

### Fix 2 — Upgrade MySQL/MariaDB

Upgrading to **MySQL 5.7.7+** or **MariaDB 10.2.2+** raises the index prefix limit to 3072 bytes. No code change required.

---

### Fix 3 — Enable `innodb_large_prefix` on the Existing Server

If upgrading isn't an option, add to `my.cnf` / `my.ini` and restart MySQL:

```ini
innodb_large_prefix  = 1
innodb_file_format   = Barracuda
innodb_file_per_table = 1
```

---

### Fix 4 — Revert to `utf8` Charset

In `config/database.php`:

```php
'charset'   => 'utf8',
'collation' => 'utf8_unicode_ci',
```

This works but sacrifices support for 4-byte Unicode characters (emoji, some CJK). Not recommended for new projects.

---

### Which Fix to Use?

| Situation | Recommended fix |
|---|---|
| New project, you control the DB server | Upgrade MySQL to 5.7.7+ |
| New project, shared hosting / old MySQL | Fix 1 (`defaultStringLength(191)`) |
| Existing project, can't change schema | Fix 3 (server `innodb_large_prefix`) |
| Emoji/Unicode not needed | Fix 4 (revert to `utf8`) |

**Fix 1 is the most portable and is explicitly documented in the Laravel 5.4 release notes.** Email addresses are never close to 191 characters in practice, so there is no real-world downside.
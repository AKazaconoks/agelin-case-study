<!-- before / laravel-specialist / laravel-specialist-2-specified-key-too-long-767 / run 2 -->

**Duration**: 60.1s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 60.12s > 60s

---
Here is the laravel-specialist agent's answer:

---

## Root Cause and Fix: "Specified key was too long; max key length is 767 bytes"

### 1. Root Cause

This error arises from the intersection of three factors:

**MySQL / MariaDB version**

Older MySQL (pre-5.7.7) and MariaDB (pre-10.2.2) limit index key prefixes to **767 bytes**. Newer versions raised that to **3072 bytes** via `innodb_large_prefix` (enabled by default in those newer releases).

**Character set**

Laravel 5.4 changed the default charset to `utf8mb4` to support full Unicode (including emoji). Under `utf8mb4`, each character occupies **up to 4 bytes** of index space instead of 3.

**Index width arithmetic**

The default migration creates `email` as `VARCHAR(255)` with a unique index:

```
255 characters × 4 bytes/character = 1020 bytes  →  exceeds the 767-byte limit
```

---

### 2. Official Recommended Fix (AppServiceProvider)

Set a **default string length of 191** in `app/Providers/AppServiceProvider.php`:

```php
use Illuminate\Support\Facades\Schema;

public function boot(): void
{
    Schema::defaultStringLength(191);
}
```

**Why 191?** `floor(767 / 4) = 191` — the largest integer that keeps a fully-indexed `utf8mb4` VARCHAR within 767 bytes (`191 × 4 = 764 bytes`).

After this change, drop any partially-created tables and re-run:

```bash
php artisan migrate:fresh
```

---

### 3. Alternative Fixes

**Option A — Update MySQL server config** (if you control the server):

```ini
[mysqld]
innodb_large_prefix  = 1
innodb_file_format   = Barracuda
innodb_file_per_table = 1
```

**Option B — Downgrade charset in `config/database.php`** (loses emoji support):

```php
'charset'   => 'utf8',
'collation' => 'utf8_unicode_ci',
```

Under `utf8`, `VARCHAR(255)` costs only `255 × 3 = 765 bytes`, just under the limit.

**Option C — Narrow specific indexed columns in the migration**:

```php
$table->string('email', 191)->unique();
```

**Option D — Upgrade MySQL/MariaDB** to a version that enables large index prefixes by default.

---

### 4. Affected vs. Unaffected Versions

| Engine   | Version     | Affected? | Notes                                     |
|----------|-------------|-----------|-------------------------------------------|
| MySQL    | < 5.7.7     | Yes       | 767-byte limit, no large prefix by default |
| MySQL    | 5.7.7+      | No        | `innodb_large_prefix` ON by default        |
| MySQL    | 8.0+        | No        | `utf8mb4` is the server default            |
| MariaDB  | < 10.2.2    | Yes       | Same 767-byte restriction                  |
| MariaDB  | 10.2.2+     | No        | `innodb_large_prefix` enabled by default   |
| MariaDB  | 10.3+       | No        | Large prefix is unconditional default      |

**Common real-world scenario:** Homebrew MySQL 5.6 on macOS, many shared Linux hosts, and default Ubuntu 14.04/16.04 apt packages all ship with affected versions.

---

### Summary

1. **Fastest fix (any environment):** `Schema::defaultStringLength(191)` in `AppServiceProvider::boot()`
2. **Best long-term fix (server control):** Upgrade to MySQL 5.7.7+ or MariaDB 10.2.2+
3. **Acceptable on legacy servers:** Switch charset back to `utf8` in `config/database.php` (only if 4-byte Unicode is not needed)
4. After any fix, re-run migrations so indexes are rebuilt under the new constraints
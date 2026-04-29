<!-- after / laravel-specialist / laravel-specialist-2-specified-key-too-long-767 / run 3 -->

**Duration**: 61.7s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 61.75s > 60s

---
Here is the full answer from the Laravel specialist:

---

## Root Cause

This error occurs when MySQL's InnoDB storage engine enforces a **767-byte maximum index key length**. Laravel 5.4 changed the default database charset to `utf8mb4` (4 bytes per character) so that full Unicode — including emoji — would be stored correctly. However, the default `users` migration indexes the `email` column as `VARCHAR(255)`, and `255 × 4 = 1020 bytes`, which exceeds the 767-byte cap on MySQL 5.6 and earlier (or any MySQL instance without `innodb_large_prefix` enabled).

---

## Recommended Fix — `AppServiceProvider`

Open `app/Providers/AppServiceProvider.php` and add one line to `boot()`:

```php
<?php

namespace App\Providers;

use Illuminate\Support\ServiceProvider;
use Illuminate\Support\Facades\Schema;   // <-- add this

class AppServiceProvider extends ServiceProvider
{
    public function boot(): void
    {
        Schema::defaultStringLength(191);  // <-- add this
    }
}
```

**Why 191?** `191 × 4 bytes = 764 bytes` — just under the 767-byte InnoDB limit. It is the largest integer that keeps a `utf8mb4` varchar index within that cap.

Then roll back any partial state and re-run migrations:

```bash
php artisan migrate:rollback
php artisan migrate
```

This is the universally recommended fix because it is a single PHP line committed to version control, requires no server/DB admin access, works on shared hosting, and preserves full `utf8mb4` Unicode support (only the index prefix is shorter, not the stored data).

---

## Alternative Fixes

| Fix | How | Downside |
|---|---|---|
| **`AppServiceProvider`** (recommended) | `Schema::defaultStringLength(191)` | None for most projects |
| **Upgrade MySQL** | Use 5.7.7+ or MariaDB 10.2.2+ | Requires server control |
| **`innodb_large_prefix`** in `my.cnf` | Add server-level config flags | Requires server access; flag removed in MySQL 8.0 |
| **Per-column length** | `$table->string('email', 191)` in migrations | Must repeat on every indexed column; can't fix package migrations |
| **Switch to `utf8`** | Change `charset`/`collation` in `config/database.php` | Loses emoji / 4-byte Unicode support |

---

## Quick Checklist

```bash
# 1. Roll back partial state
php artisan migrate:rollback

# 2. Apply the AppServiceProvider fix above

# 3. Clear config cache
php artisan config:clear

# 4. Re-run
php artisan migrate
```
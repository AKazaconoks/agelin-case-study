<!-- before / laravel-specialist / laravel-specialist-2-specified-key-too-long-767 / run 1 -->

**Duration**: 55.0s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the laravel-specialist's answer to your question:

---

## Root Cause

Laravel 5.4 changed the default database charset from `utf8` to `utf8mb4` (true 4-byte Unicode, with emoji support). The problem surfaces on **MySQL < 5.7.7** and **MariaDB < 10.2.2**, where InnoDB limits index keys to **767 bytes**.

The math breaks down like this:

- `utf8mb4` uses up to **4 bytes per character**
- A `VARCHAR(255)` column requires up to `255 × 4 = 1020 bytes` to index
- `1020 > 767` → error

Under the old `utf8` charset, `255 × 3 = 765 bytes` barely squeaked under the 767-byte limit, so this was never an issue before.

---

## The Canonical Fix (Official Laravel Recommendation)

Add one line to `App\Providers\AppServiceProvider::boot()`:

```php
<?php

namespace App\Providers;

use Illuminate\Support\Facades\Schema;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    public function boot(): void
    {
        Schema::defaultStringLength(191);
    }
}
```

`191` is the magic number: `191 × 4 = 764 bytes`, which fits within the 767-byte limit. This applies globally to all migrations automatically.

Then drop any partially-created tables and re-run:

```bash
php artisan migrate:fresh
```

---

## Alternative Fixes

| Approach | Works? | Downside |
|---|---|---|
| `Schema::defaultStringLength(191)` in `AppServiceProvider` | Yes | None significant |
| Revert `config/database.php` to `charset => utf8` | Yes | Loses emoji/4-byte Unicode support — silent data corruption risk |
| Enable `innodb_large_prefix` on the MySQL server | Yes | Requires server access, needs `ROW_FORMAT=DYNAMIC` too — fragile |
| Upgrade MySQL to 5.7.7+ / MariaDB 10.2.2+ | Yes | Infrastructure change — best long-term solution |
| Set explicit column lengths in migrations: `$table->string('email', 191)` | Yes | Must manually audit every future migration |

---

## Why `defaultStringLength(191)` is Best

- Preserves full `utf8mb4` / emoji support
- Requires no server access
- Applies automatically to all current and future migrations
- Is Laravel's own documented recommendation in the 5.4 release notes
- The practical difference between 255 and 191 characters is irrelevant for email addresses, names, slugs, and tokens
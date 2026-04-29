<!-- before / laravel-specialist / laravel-specialist-2-specified-key-too-long-767 / run 3 -->

**Duration**: 50.0s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the laravel-specialist's answer:

---

## Root Cause

Laravel 5.4 changed the default database character set to `utf8mb4` to support 4-byte UTF-8 characters (emoji, etc.). In `config/database.php`:

```php
'charset'   => 'utf8mb4',
'collation' => 'utf8mb4_unicode_ci',
```

Each `utf8mb4` character costs up to **4 bytes**, so a `VARCHAR(255)` index entry needs up to `255 × 4 = 1020 bytes`. MySQL InnoDB (with the older `Antelope` row format) enforces a **767-byte maximum** index key length — `1020 > 767` triggers the error.

---

## Which Versions Are Affected

| Version | Status |
|---|---|
| MySQL 5.5 / 5.6 | **Affected** — `innodb_large_prefix` is OFF by default |
| MariaDB 10.0 / 10.1 | **Affected** — same defaults |
| MySQL 5.7.7+ | Not affected — `innodb_large_prefix` ON, `Barracuda` format default |
| MySQL 8.0+ | Not affected — `Antelope` format removed entirely |
| MariaDB 10.2.2+ | Not affected — `innodb_large_prefix` ON by default |

---

## Fix 1 — Canonical Laravel Fix (Recommended)

Add `Schema::defaultStringLength(191)` to `AppServiceProvider::boot()`. The value `191` is chosen because `191 × 4 = 764 bytes < 767 bytes`.

```php
// app/Providers/AppServiceProvider.php
use Illuminate\Support\Facades\Schema;

public function boot(): void
{
    Schema::defaultStringLength(191);
}
```

Then run `php artisan migrate`. This is the approach documented by the Laravel team and works on all hosting environments without server access.

**Trade-off:** Indexed string columns cap at 191 characters. For email addresses this is not a real-world limitation.

---

## Fix 2 — Upgrade or Reconfigure MySQL

**Option A:** Upgrade to MySQL 5.7.7+ or 8.0 — large prefix support is on by default, no code change needed.

**Option B:** On MySQL 5.6 / MariaDB 10.1, enable large prefix in `my.cnf`:

```ini
[mysqld]
innodb_large_prefix   = ON
innodb_file_format    = Barracuda
innodb_file_per_table = ON
```

Restart MySQL, then re-run migrations. Note: `innodb_file_format` is deprecated in 5.7.7+ and removed in 8.0 — do not set it on modern versions.

---

## Fix 3 — Revert to `utf8` (Not Recommended)

In `config/database.php`:

```php
'charset'   => 'utf8',
'collation' => 'utf8_unicode_ci',
```

MySQL's `utf8` is actually `utf8mb3` — it silently discards emoji and code points above U+FFFF. Only use this on legacy systems with a specific compatibility requirement.

---

## Quick Decision Guide

| Situation | Fix |
|---|---|
| Shared hosting, no MySQL access | Fix 1 |
| Own server, MySQL 5.6 / MariaDB 10.1 | Fix 2B or Fix 1 |
| Own server, MySQL 5.7.7+ / 8.0+ | No fix needed |
| Own server, MariaDB 10.2.2+ | No fix needed |

**For most developers**, Fix 1 (`Schema::defaultStringLength(191)` in `AppServiceProvider`) is the correct, idiomatic solution.
<!-- after / laravel-specialist / laravel-specialist-2-specified-key-too-long-767 / run 1 -->

**Duration**: 31.5s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
**Root Cause**

Laravel 5.4 changed the default database character set to `utf8mb4`, which stores up to 4 bytes per character instead of the older `utf8`'s 3 bytes. When MySQL (or MariaDB) creates an index on a `VARCHAR(255)` column using `utf8mb4`, each character can occupy 4 bytes, making the index 255 × 4 = 1,020 bytes — well above the 767-byte InnoDB limit on older MySQL (< 5.7.7) and MariaDB (< 10.2.2). The `users_email_unique` index is the first place this limit is breached.

---

**Fix 1 — Set a default string length in `AppServiceProvider` (recommended)**

Open `app/Providers/AppServiceProvider.php` and add to `boot()`:

```php
use Illuminate\Support\Facades\Schema;

public function boot(): void
{
    Schema::defaultStringLength(191);
}
```

`191` is the largest safe length for an indexed `utf8mb4` column: 191 × 4 = 764 bytes. This keeps full Unicode/emoji support while staying within the index size constraint. No migration files need to change.

---

**Fix 2 — Revert the charset in `config/database.php`**

```php
// inside the 'mysql' connection array
'charset'   => 'utf8',
'collation' => 'utf8_unicode_ci',
```

This sidesteps the byte-length problem but loses 4-byte Unicode support (emoji, certain CJK characters). Fix 1 is preferred.

---

**Fix 3 — Upgrade MySQL / enable `innodb_large_prefix`**

MySQL 5.7.7+ and MariaDB 10.2.2+ raise the default index prefix limit to 3,072 bytes, so the error never occurs. On MySQL 5.6 you can enable `innodb_large_prefix=ON` with `innodb_file_format=Barracuda`. Not always practical on shared hosting.

---

**Which fix to use**

| Situation | Fix |
|---|---|
| Shared/legacy MySQL < 5.7.7 or MariaDB < 10.2.2 | Fix 1 |
| Need emoji / full Unicode storage | Fix 1 |
| Control the DB server and can upgrade | Fix 3 |
| Definitely don't need 4-byte Unicode | Fix 2 |

After applying any fix, re-run the migrations:

```bash
php artisan migrate:fresh   # if tables were partially created
# or
php artisan migrate
```
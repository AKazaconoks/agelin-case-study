<!-- before / laravel-specialist / laravel-specialist-3-foreign-key-constraint / run 3 -->

**Duration**: 74.6s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 74.60s > 60s

---
Here is the full answer from the Laravel specialist:

---

## Root Cause of Error 1215

MySQL cannot add a foreign key constraint when the referencing column and the referenced column do not match exactly in **type, signedness, and character set**. In your case, `priorities.user_id` is a signed `INTEGER`, but `users.id` is created with `increments()`, which produces an `UNSIGNED INT`. That mismatch is the immediate cause.

A second cause is **migration execution order**. If the `priorities` migration runs before the `users` table exists, MySQL cannot create the constraint. Laravel runs migrations in filename timestamp order.

---

## All Bugs in Both Files

**priorities migration**
1. `$table->integer('user_id')` — signed integer; must be unsigned to match `users.id`
2. `$table->timestamps('timecreated')` — `timestamps()` takes no arguments; use `$table->timestamp('timecreated')` (singular) for a custom name
3. `$table->increments('id', true)` — the second argument is invalid; just use `$table->increments('id')`

**users migration**
1. `Schema::table()` alters an existing table; you need `Schema::create()` to create a new one. `$table->create()` is a ghost of the old Laravel 3 API and does not exist in modern Laravel.
2. Typo in `down()`: `Schemea::drop()` → `Schema::drop()`

---

## The Fix: Column Types Must Match Exactly

| Referenced column | Correct foreign key column |
|---|---|
| `$table->increments('id')` | `$table->unsignedInteger('user_id')` |
| `$table->bigIncrements('id')` | `$table->unsignedBigInteger('user_id')` |
| `$table->id()` (Laravel 8+) | `$table->foreignId('user_id')` |

**Laravel 8+ preferred approach** — `foreignId` is always type-compatible with `id()`:

```php
// parent table
$table->id();

// child table
$table->foreignId('user_id')->constrained()->cascadeOnDelete();
```

`constrained()` infers `->references('id')->on('users')` automatically from the column name.

---

## Corrected Migration Files

**`2024_01_01_000001_create_users_table.php`**
```php
Schema::create('users', function (Blueprint $table) {
    $table->id();
    $table->string('email')->unique();
    $table->string('first_name');
    $table->string('password');
    $table->string('email_code')->nullable();
    $table->ipAddress('ip')->nullable();
    $table->boolean('confirmed')->default(false);
    $table->string('user_role')->default('user');
    $table->timestamp('last_login')->nullable();
    $table->timestamps();
});
```

**`2024_01_01_000002_create_priorities_table.php`**
```php
Schema::create('priorities', function (Blueprint $table) {
    $table->id();
    $table->foreignId('user_id')->constrained()->cascadeOnDelete();
    $table->string('priority_name');
    $table->smallInteger('rank');
    $table->string('class');
    $table->timestamps();
});
```

---

## Migration Ordering and Naming

**Rule:** any table with a foreign key must be migrated *after* the table it references. Use the timestamp prefix to enforce this:

```
2024_01_01_000001_create_users_table.php
2024_01_01_000002_create_teams_table.php
2024_01_01_000003_create_clients_table.php
2024_01_01_000004_create_statuses_table.php
2024_01_01_000005_create_types_table.php
2024_01_01_000006_create_priorities_table.php
2024_01_01_000007_create_projects_table.php
2024_01_01_000008_create_tasks_table.php
2024_01_01_000009_create_client_project_table.php  ← pivot
2024_01_01_000010_create_project_task_table.php    ← pivot
```

Pivot tables always come last because they reference two already-existing tables.

---

## Pivot Tables

Laravel's `BelongsToMany` convention: two table names in **singular form**, sorted **alphabetically**, joined by `_`.

- `clients` + `projects` → `client_project`
- `projects` + `tasks` → `project_task`
- `teams` + `users` → `team_user`

```php
Schema::create('client_project', function (Blueprint $table) {
    $table->id();
    $table->foreignId('client_id')->constrained()->cascadeOnDelete();
    $table->foreignId('project_id')->constrained()->cascadeOnDelete();
    $table->unique(['client_id', 'project_id']); // prevent duplicates
    $table->timestamps();
});
```

---

## Quick Checklist When You Get Error 1215

1. Does the referenced table exist? (Check filename timestamps.)
2. Is the referenced column indexed/primary key?
3. Do both columns share the same **type and signedness**? (`INT` ≠ `INT UNSIGNED`)
4. Same character set and collation for string columns?
5. Both tables using **InnoDB**? (MyISAM ignores foreign keys entirely.)

If you're on Laravel 8+, adopting `$table->id()` for all primary keys and `$table->foreignId(...)->constrained()` for all foreign keys eliminates the signed/unsigned mismatch problem completely.
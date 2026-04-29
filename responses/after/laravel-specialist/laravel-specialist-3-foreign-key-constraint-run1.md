<!-- after / laravel-specialist / laravel-specialist-3-foreign-key-constraint / run 1 -->

**Duration**: 88.8s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 88.77s > 60s

---
Here is the full answer from the Laravel specialist:

---

## Diagnosis

Error 1215 occurs when MySQL cannot resolve a foreign key reference at the moment the `ALTER TABLE` statement runs. The three root causes here are:

1. **Migration order** — if `priorities` runs before `users` exists, the reference target does not exist yet.
2. **Column type mismatch** — `priorities.user_id` is a signed `INTEGER`, but `users.id` is created by `increments()`, which produces an `UNSIGNED INT`. MySQL refuses a foreign key between signed and unsigned columns.
3. **Inline foreign key declaration inside `Schema::create`** — defining the FK in the same `create()` call is unreliable on some MySQL versions. It should be added after the referenced table is confirmed to exist.

---

## All issues in both files

**users migration**

| Issue | Detail |
|---|---|
| `Schema::table` instead of `Schema::create` | `Schema::table` alters an existing table; `Schema::create` creates a new one. |
| `$table->create()` inside the closure | Not a valid Blueprint method — will throw a fatal error. |
| `Schemea::drop` typo in `down()` | `Schemea` is undefined; rolling back will fail. |

**priorities migration**

| Issue | Detail |
|---|---|
| `$table->integer('user_id')` | Produces a signed `INT`. `users.id` is `UNSIGNED INT`. Type mismatch = error 1215. |
| `$table->timestamps('timecreated')` | `timestamps()` accepts no arguments — use singular `->timestamp('timecreated')` instead. |
| `$table->increments('id', true)` | `increments()` only takes a column name; the second argument is silently ignored. |

---

## Corrected migrations

**`create_users_table.php`**
```php
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('users', function (Blueprint $table) {
            $table->increments('id');           // UNSIGNED INT AUTO_INCREMENT PRIMARY KEY
            $table->string('email')->unique();
            $table->string('first_name');
            $table->string('password');
            $table->string('email_code');
            $table->string('time_created');
            $table->string('ip');
            $table->string('confirmed');
            $table->string('user_role');
            $table->string('salt');
            $table->string('last_login');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('users');
    }
};
```

**`create_priorities_table.php`**
```php
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('priorities', function (Blueprint $table) {
            $table->increments('id');
            $table->unsignedInteger('user_id');         // must match users.id (UNSIGNED INT)
            $table->string('priority_name');
            $table->smallInteger('rank');
            $table->text('class');
            $table->timestamps();

            $table->foreign('user_id')
                  ->references('id')
                  ->on('users')
                  ->onDelete('cascade');
        });
    }

    public function down(): void
    {
        Schema::table('priorities', function (Blueprint $table) {
            $table->dropForeign(['user_id']);
        });

        Schema::dropIfExists('priorities');
    }
};
```

**The single fix that eliminates error 1215: `unsignedInteger('user_id')` instead of `integer('user_id')`.**

---

## Best-practice guide for your broader schema

### 1. Migration timestamps control execution order

Laravel runs migrations in filename order. Tables that hold FKs must have a later timestamp than the tables they reference:

```
2014_10_12_000000_create_users_table.php
2014_10_12_000001_create_teams_table.php
2014_10_12_000002_create_clients_table.php
2014_10_12_000003_create_projects_table.php
2014_10_12_000004_create_statuses_table.php
2014_10_12_000005_create_priorities_table.php
2014_10_12_000006_create_types_table.php
2014_10_12_000007_create_tasks_table.php
2014_10_12_000008_create_client_project_table.php   -- pivot
2014_10_12_000009_create_project_task_table.php      -- pivot
```

### 2. Always match column types across the FK boundary

| Primary key | Matching FK column |
|---|---|
| `$table->increments('id')` | `$table->unsignedInteger('foreign_id')` |
| `$table->id()` (Laravel 7+) | `$table->foreignId('foreign_id')` or `$table->unsignedBigInteger('foreign_id')` |

Do **not** mix `increments()` and `id()` across related tables — they produce different integer sizes.

### 3. Modern shorthand: `foreignId()->constrained()` (Laravel 7+)

```php
// Instead of:
$table->unsignedBigInteger('user_id');
$table->foreign('user_id')->references('id')->on('users');

// Write:
$table->foreignId('user_id')->constrained()->onDelete('cascade');
```

`constrained()` infers the table name from the column name by convention. Use `$table->id()` everywhere if you go this route.

### 4. Tasks table with multiple FKs

```php
Schema::create('tasks', function (Blueprint $table) {
    $table->id();
    $table->foreignId('project_id')->constrained()->onDelete('cascade');
    $table->foreignId('user_id')->constrained()->onDelete('cascade');
    $table->foreignId('status_id')->constrained()->onDelete('restrict');
    $table->foreignId('priority_id')->constrained()->onDelete('restrict');
    $table->foreignId('type_id')->constrained()->onDelete('restrict');
    $table->string('title');
    $table->text('description')->nullable();
    $table->timestamp('due_at')->nullable();
    $table->timestamps();
});
```

### 5. Pivot tables

Laravel convention: singular model names, alphabetical order, snake_case.

```php
// client_project pivot
Schema::create('client_project', function (Blueprint $table) {
    $table->foreignId('client_id')->constrained()->onDelete('cascade');
    $table->foreignId('project_id')->constrained()->onDelete('cascade');
    $table->primary(['client_id', 'project_id']);
});
```

> Note: `client_project` not `clients_projects` — Laravel's `BelongsToMany` derives the pivot table name by sorting the two singular model names alphabetically. You can override it with `->belongsToMany(Project::class, 'clients_projects')` if you prefer plural.

### 6. `down()` must drop FKs before dropping the table

```php
public function down(): void
{
    Schema::table('tasks', function (Blueprint $table) {
        $table->dropForeign(['project_id']);
        $table->dropForeign(['user_id']);
        // ...
    });

    Schema::dropIfExists('tasks');
}
```

### Useful commands

```bash
php artisan migrate:fresh      # wipe and re-run all migrations in order
php artisan migrate --pretend  # preview SQL without executing
php artisan migrate            # incremental run for new migrations only
```
<!-- before / laravel-specialist / laravel-specialist-3-foreign-key-constraint / run 2 -->

**Duration**: 78.6s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 78.57s > 60s

---
Here is the full answer from the Laravel specialist:

---

## Root Causes

### 1. Column type mismatch (the primary cause)

This is the most common reason for error 1215. `$table->increments('id')` creates an **`UNSIGNED INT`**, but `$table->integer('user_id')` creates a **signed `INT`**. MySQL refuses to create a foreign key between mismatched signedness.

Fix: use `unsignedInteger` (or the modern `foreignId` shorthand):

```php
$table->unsignedInteger('user_id');
```

### 2. Migration execution order

Laravel runs migrations by filename timestamp. If `priorities` migrates before `users`, the `users` table doesn't exist yet when MySQL tries to add the constraint. The parent table **must** have an earlier timestamp.

### 3. `Schema::table()` vs `Schema::create()`

Your `users` migration uses `Schema::table()` (modifies an existing table) but should use `Schema::create()` (creates a new table). The `$table->create()` call inside the Blueprint callback is also not a valid method.

### 4. `$table->timestamps('timecreated')` is wrong

`timestamps()` takes no arguments — it always creates `created_at` and `updated_at`. Use `$table->timestamp('timecreated')` (singular) if you need a custom name.

### 5. Typo in `down()`

`Schemea::drop('users')` — note the typo. This will throw a fatal error on rollback.

---

## Corrected Migration Files

**`create_users_table` (earlier timestamp):**

```php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('users', function (Blueprint $table) {
            $table->id();                          // UNSIGNED BIGINT AUTO_INCREMENT
            $table->string('email')->unique();
            $table->string('first_name');
            $table->string('password');
            $table->string('email_code')->nullable();
            $table->string('ip', 45)->nullable();
            $table->string('confirmed')->default('0');
            $table->string('user_role')->default('user');
            $table->string('salt')->nullable();
            $table->timestamp('last_login')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('users');
    }
};
```

**`create_priorities_table` (later timestamp):**

```php
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('priorities', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('priority_name');
            $table->smallInteger('rank')->unsigned();
            $table->string('class');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('priorities');
    }
};
```

---

## Foreign Key Best Practices

### Always match column types

| Parent column | Legacy child column | Modern equivalent |
|---|---|---|
| `increments('id')` — UNSIGNED INT | `unsignedInteger('user_id')` | `foreignId('user_id')` |
| `id()` — UNSIGNED BIGINT | `unsignedBigInteger('user_id')` | `foreignId('user_id')` |

### Use `foreignId()->constrained()` (Laravel 7+)

`foreignId('user_id')` creates an `UNSIGNED BIGINT`. Chaining `->constrained()` infers the referenced table from the column name (`user_id` → `users.id`) and adds the constraint automatically.

```php
// When column name follows convention
$table->foreignId('user_id')->constrained()->cascadeOnDelete();

// When it doesn't (e.g. assigned_to → users)
$table->foreignId('assigned_to')->constrained('users')->cascadeOnDelete();

// Nullable / optional relation
$table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
```

### Referential actions

```php
->cascadeOnDelete()    // DELETE parent → DELETE children
->nullOnDelete()       // DELETE parent → SET NULL on child FK
->restrictOnDelete()   // DELETE parent → ERROR if children exist (MySQL default)
```

---

## Pivot / Junction Tables

Follow Laravel's convention: **singular model names in alphabetical order** (`client_project`, not `clients_projects`).

```php
Schema::create('client_project', function (Blueprint $table) {
    $table->foreignId('client_id')->constrained()->cascadeOnDelete();
    $table->foreignId('project_id')->constrained()->cascadeOnDelete();
    $table->primary(['client_id', 'project_id']); // prevents duplicate rows
    $table->timestamp('assigned_at')->nullable();
});
```

In the model:

```php
// Client.php
public function projects(): BelongsToMany
{
    return $this->belongsToMany(Project::class); // infers 'client_project'
}
```

---

## Suggested Migration Order for Your Schema

Control order via timestamp prefixes in filenames:

1. `create_users_table`
2. `create_teams_table`
3. `create_clients_table`
4. `create_projects_table`
5. `create_statuses_table` / `create_types_table` / `create_priorities_table`
6. `create_tasks_table`
7. Pivot tables (`client_project`, `project_task`, etc.)

Verify order with `php artisan migrate:status`, and during development reset cleanly with `php artisan migrate:fresh`.

---

## Quick Diagnostic Checklist for Error 1215

1. Does the parent table exist and did its migration run first?
2. Do both columns share the same type **and** signedness (both `UNSIGNED`)?
3. Is the referenced column a primary key or unique index?
4. Are both tables using InnoDB? (MyISAM doesn't support foreign keys)
5. On string FKs — do charsets/collations match?

For the exact MySQL reason, run `SHOW ENGINE INNODB STATUS` immediately after the failure and check the `LATEST FOREIGN KEY ERROR` section.
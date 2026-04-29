<!-- before / laravel-specialist / laravel-specialist-3-foreign-key-constraint / run 1 -->

**Duration**: 66.8s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 66.80s > 60s

---
Here is the full answer from the Laravel specialist:

---

## Root Cause of the Error

MySQL error 1215 "Cannot add foreign key constraint" has two causes here, and you have both:

1. **Migration order** — Laravel runs migrations sorted alphabetically by filename (timestamp prefix). If your `priorities` migration runs before `users` is created, MySQL tries to add a foreign key pointing at a table that doesn't exist yet.

2. **Column type mismatch** — `$table->integer('user_id')` creates a *signed* `INT`, but `$table->increments('id')` creates an *unsigned* `INT`. MySQL requires both sides of a foreign key to have the exact same type, including signedness. This alone will cause error 1215.

---

## All Issues in Both Migration Files

### priorities migration

| # | Issue |
|---|-------|
| 1 | `$table->increments('id', true)` — `increments()` takes no second argument |
| 2 | `$table->integer('user_id')` creates a **signed** INT; it must be `unsignedInteger` or `unsignedBigInteger` |
| 3 | `$table->timestamps('timecreated')` — `timestamps()` takes no arguments; use singular `$table->timestamp('timecreated')` for a custom name |

### users migration

| # | Issue |
|---|-------|
| 4 | `Schema::table` **modifies** an existing table; use `Schema::create` to create a new one |
| 5 | `$table->create()` inside the closure is not a valid Blueprint method — remove it |
| 6 | `Schemea::drop('users')` in `down()` — typo; should be `Schema::drop` |

---

## Corrected Migration Files

**`users` table** — filename timestamp must be earlier than `priorities`:

```php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('users', function (Blueprint $table) {
            $table->id();                          // BIGINT UNSIGNED AUTO_INCREMENT
            $table->string('email')->unique();
            $table->string('first_name');
            $table->string('password');
            $table->string('email_code');
            $table->string('ip');
            $table->string('confirmed');
            $table->string('user_role');
            $table->string('salt');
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

**`priorities` table** — filename timestamp must be later than `users`:

```php
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('priorities', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('priority_name');
            $table->smallInteger('rank');
            $table->text('class');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('priorities');
    }
};
```

`foreignId('user_id')` (Laravel 7+) creates an `UNSIGNED BIGINT` that exactly matches `$table->id()`. `->constrained()` infers the `users` table and `id` column from the column name automatically.

For Laravel 6 and below, replace those two lines with:
```php
$table->unsignedBigInteger('user_id');
$table->foreign('user_id')->references('id')->on('users')->onDelete('cascade');
```

---

## Migration Ordering Best Practice

Control the order via the timestamp prefix in your filenames. Parent tables must always have an earlier timestamp:

```
2024_01_01_000001_create_users_table.php       ← parent, runs first
2024_01_01_000002_create_clients_table.php     ← parent, runs first
2024_01_01_000003_create_projects_table.php    ← references users + clients
2024_01_01_000004_create_priorities_table.php  ← references users
2024_01_01_000005_create_tasks_table.php       ← references projects, users, etc.
```

---

## Pivot Tables (Many-to-Many)

Laravel convention: singular model names in alphabetical order, e.g. `client_project` (not `clients_projects`).

```php
Schema::create('client_project', function (Blueprint $table) {
    $table->foreignId('client_id')->constrained()->cascadeOnDelete();
    $table->foreignId('project_id')->constrained()->cascadeOnDelete();
    $table->primary(['client_id', 'project_id']); // prevents duplicates
});
```

For `project → tasks`, that's a standard one-to-many — the `tasks` table just holds a `project_id` foreign key column, no pivot table needed.

---

## The Two Rules That Prevent 95% of FK Errors

1. The **parent table migration must run first** — control this with the filename timestamp.
2. The **FK column type must exactly match** the referenced column. Use `foreignId()` + `constrained()` everywhere and this is handled for you automatically.
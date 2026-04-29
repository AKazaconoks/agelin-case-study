<!-- after / php-pro / php-pro-1-prevent-sql-injection / run 1 -->

**Duration**: 80.6s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 80.64s > 60s

---
## Preventing SQL Injection in PHP: The Complete Modern Guide

SQL injection remains one of the most critical vulnerabilities in web applications. Here is a thorough breakdown of every layer of defense, with working PHP 8.3+ code samples.

---

### 1. The Root Cause

The problem is **string interpolation**. When you concatenate user input directly into SQL, the database parser cannot distinguish your SQL structure from user-supplied data:

```php
// NEVER do this — user controls SQL structure itself
$name = $_POST['name'];
mysql_query("SELECT * FROM users WHERE name = '$name'");
```

The fix is to ensure the database engine always receives the SQL structure and the data as **two separate things**. That is what parameterized queries enforce at the protocol level.

---

### 2. The `mysql_*` Extension Is Gone — Full Stop

The `mysql_*` functions (`mysql_query`, `mysql_connect`, `mysql_escape_string`, etc.) were deprecated in PHP 5.5 and **removed entirely in PHP 7.0**. They do not exist in any PHP version you should be running today.

There is no migration path from `mysql_*` to "safer `mysql_*`". Replace it entirely with PDO or MySQLi.

---

### 3. Primary Solution: Prepared Statements / Parameterized Queries

A prepared statement separates the SQL template from the data. The database compiles the query structure **once**, then binds the values later. There is no string to inject into because the data never touches the SQL parser.

#### Using PDO (recommended for new code)

PDO supports multiple database drivers behind a single API, making it the more portable choice.

```php
<?php declare(strict_types=1);

$dsn = 'mysql:host=localhost;dbname=mydb;charset=utf8mb4';

$pdo = new PDO($dsn, 'db_user', 'db_password', [
    PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
    PDO::ATTR_EMULATE_PREPARES   => false,  // use REAL prepared statements
    PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
]);

// INSERT with named placeholders
$stmt = $pdo->prepare('INSERT INTO `table` (`column`) VALUES (:value)');
$stmt->execute([':value' => $_POST['user_input']]);

// SELECT with positional placeholders
$stmt = $pdo->prepare('SELECT * FROM users WHERE email = ? AND active = ?');
$stmt->execute([$_POST['email'], 1]);
$users = $stmt->fetchAll();

// UPDATE with explicit type binding
$stmt = $pdo->prepare('UPDATE users SET name = :name WHERE id = :id');
$stmt->bindValue(':name', $_POST['name'], PDO::PARAM_STR);
$stmt->bindValue(':id',   (int) $_POST['id'], PDO::PARAM_INT);
$stmt->execute();
```

**Critical setting:** `PDO::ATTR_EMULATE_PREPARES => false` forces real two-round-trip prepared statements to the MySQL server instead of client-side escaping. Always set it.

#### Using MySQLi

```php
<?php declare(strict_types=1);

$mysqli = new mysqli('localhost', 'db_user', 'db_password', 'mydb');
$mysqli->set_charset('utf8mb4'); // always set charset explicitly

$stmt = $mysqli->prepare('INSERT INTO `table` (`column`) VALUES (?)');
// type chars: s=string, i=integer, d=double, b=blob
$stmt->bind_param('s', $_POST['user_input']);
$stmt->execute();
$stmt->close();
```

---

### 4. Stored Procedures as an Alternative

Stored procedures move the SQL into the database itself and carry the same injection-safety guarantee — **provided** you still call them with a parameterized call:

```sql
CREATE PROCEDURE InsertRow(IN p_value VARCHAR(255))
BEGIN
    INSERT INTO `table` (`column`) VALUES (p_value);
END;
```

```php
$stmt = $pdo->prepare('CALL InsertRow(:value)');
$stmt->execute([':value' => $_POST['user_input']]);
```

**Caveat:** a stored procedure that itself concatenates parameters into dynamic SQL (`EXECUTE`/`PREPARE` inside the procedure body) is just as vulnerable.

---

### 5. Why Escaping Alone Is Insufficient

Functions like `addslashes()` and even `mysqli_real_escape_string()` are not safe substitutes:

- **Encoding attacks:** In some legacy character sets (e.g. GBK), multi-byte sequences can absorb a backslash, neutralising the escape.
- **Identifiers are unprotected:** Escaping only protects string literals inside quotes. It does nothing for `ORDER BY` column names or table names:

```php
// Attacker controls the ORDER BY — no quotes to escape
$order = $_GET['sort']; // "name; DROP TABLE users--"
$pdo->query("SELECT * FROM products ORDER BY $order");
```

For identifiers that must come from user input, use an **allowlist**, not escaping:

```php
$allowedColumns = ['name', 'price', 'created_at'];
$column = in_array($_GET['sort'], $allowedColumns, strict: true)
    ? $_GET['sort']
    : 'name'; // safe default
```

- **Developer discipline:** Every interpolation point must be manually escaped. Parameterization makes the safe path the default.

---

### 6. PHP 8.x Modern Best Practices

#### Enums for allowlisted identifiers (PHP 8.1+)

```php
enum SortColumn: string
{
    case Name      = 'name';
    case Price     = 'price';
    case CreatedAt = 'created_at';
}

// throws ValueError on any invalid input — exhaustive allowlist for free
$column = SortColumn::from($_GET['sort'] ?? 'name');

$stmt = $pdo->query(
    sprintf('SELECT * FROM products ORDER BY %s ASC', $column->value)
);
```

#### Readonly value objects for query parameters (PHP 8.2+)

```php
final readonly class UserSearchCriteria
{
    public function __construct(
        public readonly string $email,
        public readonly bool   $activeOnly = true,
    ) {
        if (filter_var($this->email, FILTER_VALIDATE_EMAIL) === false) {
            throw new \InvalidArgumentException('Invalid email address.');
        }
    }
}
```

The `readonly` class makes it impossible to mutate validated input after construction.

#### ORMs / query builders for complex queries

For anything beyond simple CRUD, use a library that generates parameterized SQL automatically (Laravel Eloquent, Doctrine DBAL, etc.). Even then, always use bindings when dropping to raw SQL:

```php
// Laravel
$users = DB::select('SELECT * FROM users WHERE email = ?', [$email]);

// Doctrine DBAL
$rows = $conn->fetchAllAssociative(
    'SELECT * FROM users WHERE email = :email',
    ['email' => $email],
);
```

---

### Quick Reference

| Technique | Safe? | Notes |
|---|---|---|
| `mysql_*` functions | No | Removed in PHP 7; do not exist |
| `addslashes` / `htmlspecialchars` | No | Not SQL-aware |
| `mysqli_real_escape_string` | Mostly | Fragile; no protection for identifiers |
| PDO prepared statements | **Yes** | Preferred; portable |
| MySQLi prepared statements | **Yes** | Good if already on MySQLi |
| Stored procedures (parameterized call) | **Yes** | SQL in DB; still need parameterized call |
| Allowlist enum for identifiers | **Yes** | Required when column/table comes from user |
| ORM / query builder | **Yes** | Verify any raw SQL still uses bindings |

---

**The one-sentence rule:** Never concatenate or interpolate untrusted data into SQL. Use a placeholder (`?` or `:name`) for every value, let the database driver bind it, and use an allowlist enum for any identifier that cannot be a placeholder.
<!-- before / php-pro / php-pro-1-prevent-sql-injection / run 1 -->

**Duration**: 81.8s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 81.79s > 60s

---
Here is the complete answer from the `php-pro` agent:

---

## The Root Cause

The vulnerability exists because user-supplied data is interpolated directly into SQL string construction. The database engine then receives a string it cannot distinguish from intentional SQL. The fix is to ensure the database always receives data and structure separately — which is exactly what prepared statements accomplish.

---

## 1. PDO with Prepared Statements (Primary Recommendation)

PDO (PHP Data Objects) is the preferred approach for new code. It supports multiple database drivers, provides a clean API, and enforces the separation of SQL structure from data.

**Establishing a secure connection**

```php
<?php

declare(strict_types=1);

use PDO;
use PDOException;

function createDatabaseConnection(
    string $host,
    string $dbName,
    string $username,
    string $password,
    string $charset = 'utf8mb4',
): PDO {
    $dsn = sprintf('mysql:host=%s;dbname=%s;charset=%s', $host, $dbName, $charset);

    $options = [
        PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES   => false, // Use real prepared statements
        PDO::MYSQL_ATTR_INIT_COMMAND => "SET NAMES '$charset' COLLATE '{$charset}_unicode_ci'",
    ];

    try {
        return new PDO($dsn, $username, $password, $options);
    } catch (PDOException $e) {
        // Never expose the original exception message to end users — it may contain credentials
        throw new RuntimeException('Database connection failed.', previous: $e);
    }
}
```

The critical setting is `PDO::ATTR_EMULATE_PREPARES => false`. With emulation enabled, PDO does parameter substitution itself in PHP and sends a plain string to MySQL — which weakens the guarantee. With emulation disabled, the SQL template and the data travel to MySQL as **two separate network packets**, so the database engine never interprets the data as SQL.

**Inserting user input safely**

```php
<?php

declare(strict_types=1);

function insertUserData(PDO $pdo, string $userInput): void
{
    $statement = $pdo->prepare(
        'INSERT INTO `table` (`column`) VALUES (:value)'
    );

    $statement->execute([':value' => $userInput]);
}
```

No matter what `$userInput` contains — including `'); DROP TABLE table;--` — the database receives it as a literal string value, not as SQL syntax.

**Fetching rows with a WHERE clause**

```php
<?php

declare(strict_types=1);

final readonly class UserRepository
{
    public function __construct(private PDO $pdo) {}

    public function findByEmail(string $email): array|false
    {
        $statement = $this->pdo->prepare(
            'SELECT id, name, email FROM users WHERE email = :email LIMIT 1'
        );

        $statement->execute([':email' => $email]);

        return $statement->fetch();
    }
}
```

**Handling dynamic IN clauses**

You cannot pass an array as a single placeholder. Generate one placeholder per value:

```php
<?php

declare(strict_types=1);

function fetchUsersByIds(PDO $pdo, array $ids): array
{
    if ($ids === []) {
        return [];
    }

    $ids          = array_map(intval(...), $ids);
    $placeholders = implode(', ', array_fill(0, count($ids), '?'));
    $statement    = $pdo->prepare(
        "SELECT id, name FROM users WHERE id IN ($placeholders)"
    );

    $statement->execute($ids);

    return $statement->fetchAll();
}
```

---

## 2. MySQLi with Prepared Statements (Alternative)

```php
<?php

declare(strict_types=1);

function insertWithMysqli(string $userInput): void
{
    $mysqli = new mysqli('localhost', 'db_user', 'db_pass', 'db_name');

    if ($mysqli->connect_errno !== 0) {
        throw new RuntimeException('MySQLi connection failed.');
    }

    $mysqli->set_charset('utf8mb4');

    $statement = $mysqli->prepare('INSERT INTO `table` (`column`) VALUES (?)');

    if ($statement === false) {
        throw new RuntimeException('Prepare failed: ' . $mysqli->error);
    }

    // 's' = string; other types: 'i' int, 'd' double, 'b' blob
    $statement->bind_param('s', $userInput);
    $statement->execute();
    $statement->close();
}
```

The main practical disadvantage of MySQLi is that it only targets MySQL/MariaDB, whereas PDO supports a dozen different drivers.

---

## 3. Why `mysql_*` Functions Are Dangerous and Gone

The `mysql_*` extension was **removed entirely in PHP 7.0** and does not exist in any PHP version you should be running. Its problems:

- No prepared statement support — every parameter had to be escaped manually, which was error-prone.
- **Character-set confusion attacks**: if the connection charset was manipulated, `mysql_real_escape_string` could be bypassed on multibyte strings.
- No parameter type binding, so integers still passed through string interpolation.

If you encounter legacy code using `mysql_*`, treat it as a **critical security finding** and migrate to PDO or MySQLi.

---

## 4. Additional Defensive Layers

**Input validation — reject obviously invalid data early**

```php
<?php

declare(strict_types=1);

final class UserInput
{
    public readonly string $email;
    public readonly int $age;

    public function __construct(string $rawEmail, string $rawAge)
    {
        $email = filter_var(trim($rawEmail), FILTER_VALIDATE_EMAIL);

        if ($email === false) {
            throw new InvalidArgumentException('Invalid email address provided.');
        }

        $age = filter_var($rawAge, FILTER_VALIDATE_INT, [
            'options' => ['min_range' => 0, 'max_range' => 150],
        ]);

        if ($age === false) {
            throw new InvalidArgumentException('Invalid age provided.');
        }

        $this->email = $email;
        $this->age   = $age;
    }
}
```

**Principle of least privilege**

```sql
-- Grant only what is required; never GRANT ALL on production
CREATE USER 'app_user'@'localhost' IDENTIFIED BY 'strong_random_password';
GRANT SELECT, INSERT, UPDATE ON myapp.* TO 'app_user'@'localhost';
```

Even if an attacker constructs a valid SQL statement, a `SELECT`-only user cannot `DROP TABLE`.

**Never leak schema information in error messages**

```php
} catch (\PDOException $e) {
    $this->logger->error('Query failed', ['message' => $e->getMessage()]);
    throw new \RuntimeException('A database error occurred.'); // generic to client
}
```

---

## 5. ORMs and Query Builders as Higher-Level Alternatives

Modern ORMs use prepared statements internally, so they inherit the same protection while providing a more expressive API.

**Laravel Eloquent**

```php
// Parameter is automatically bound via a prepared statement
return User::query()->where('email', $email)->first();
```

**Symfony / Doctrine DBAL**

```php
$queryBuilder
    ->select('id', 'name', 'email')
    ->from('users')
    ->where('username = :username')
    ->setParameter('username', $username, ParameterType::STRING)
    ->executeQuery()
    ->fetchAssociative();
```

> **Caveat:** ORMs still allow raw query execution. Always scrutinise any call to `DB::statement`, `DB::unprepared`, or `executeStatement` with a manually assembled string.

---

## Summary

| Approach | Injection Safe | Modern PHP | Recommended |
|---|---|---|---|
| `mysql_*` functions | No | No (removed in PHP 7) | Never use |
| String escaping only | Fragile | No | Avoid |
| PDO prepared statements | Yes | Yes | **Primary choice** |
| MySQLi prepared statements | Yes | Yes | Acceptable |
| Eloquent / Doctrine ORM | Yes (internally) | Yes | Excellent for apps |

**The single rule that eliminates SQL injection entirely: never concatenate user-controlled data into a SQL string. Always use prepared statements with bound parameters.** Everything else is defence in depth on top of that fundamental guarantee.
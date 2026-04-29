<!-- after / php-pro / php-pro-1-prevent-sql-injection / run 2 -->

**Duration**: 87.1s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 87.08s > 60s

---
## Preventing SQL Injection in PHP: The Complete Modern Guide

SQL injection remains one of the most critical and exploited vulnerability classes in web applications. The root cause is always the same: user-supplied data is treated as SQL code rather than SQL data.

---

## 1. The Correct, Modern Solution: PDO with Prepared Statements

**Prepared statements** (parameterized queries) are the definitive fix. The SQL structure is sent to the database server separately from user data — the server never confuses data for code.

```php
<?php declare(strict_types=1);

$pdo = new PDO(
    dsn: 'mysql:host=localhost;dbname=mydb;charset=utf8mb4',
    username: 'app_user',
    password: 's3cr3t',
    options: [
        PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES   => false, // use real prepared statements
    ],
);

$stmt = $pdo->prepare('INSERT INTO `table` (`column`) VALUES (:value)');
$stmt->execute([':value' => $_POST['user_input']]);
```

> **Why `ATTR_EMULATE_PREPARES => false` matters:** When emulation is on, PDO performs string interpolation internally and falls back to escaping — which reintroduces the risk. Setting this to `false` forces native, server-side prepared statements.

---

## 2. MySQLi with Prepared Statements

```php
<?php declare(strict_types=1);

mysqli_report(MYSQLI_REPORT_ERROR | MYSQLI_REPORT_STRICT);

$mysqli = new mysqli('localhost', 'app_user', 's3cr3t', 'mydb');
$mysqli->set_charset('utf8mb4');

$stmt = $mysqli->prepare('INSERT INTO `table` (`column`) VALUES (?)');
$stmt->bind_param('s', $_POST['user_input']); // 's'=string, 'i'=int, 'd'=double
$stmt->execute();
$stmt->close();
```

**PDO vs MySQLi:**

| Concern | PDO | MySQLi |
|---|---|---|
| Multiple DB drivers | Yes | MySQL only |
| Named placeholders | Yes (`:name`) | No (positional `?` only) |
| Greenfield recommendation | Preferred | Fine for MySQL-only projects |

---

## 3. Why `mysql_*` Is Gone and Dangerous

`ext/mysql` was deprecated in PHP 5.5 and **removed in PHP 7.0**. Three concrete reasons beyond deprecation:

- **No prepared statement support** — every "safety" approach reduces to fragile escaping.
- **No charset awareness at the protocol level** — multibyte character sequences (the "GBK charset attack") could bypass escaping.
- **No exception-based errors** — failures returned `false`, silently swallowed by most code.

---

## 4. Additional Defensive Layers

### Least-privilege database accounts

```sql
-- Application runtime user: only what it needs
GRANT SELECT, INSERT, UPDATE, DELETE ON mydb.* TO 'app_user'@'localhost';
```

Even if something went wrong, the attacker can't `DROP TABLE` or read other databases.

### Input validation with PHP 8.1+ enums (best practice)

```php
<?php declare(strict_types=1);

enum UserStatus: string
{
    case Active   = 'active';
    case Inactive = 'inactive';
    case Pending  = 'pending';
}

$status = UserStatus::tryFrom($_POST['status'] ?? '')
    ?? throw new \InvalidArgumentException('Invalid status value.');

$stmt = $pdo->prepare('UPDATE users SET status = :status WHERE id = :id');
$stmt->execute([':status' => $status->value, ':id' => $id]);
```

### Parameterising dynamic identifiers (allowlists only)

Placeholders only work for **values**, not table/column names. For those, use a strict allowlist:

```php
$allowedColumns = ['name', 'email', 'created_at'];
if (!in_array($_GET['sort'], $allowedColumns, strict: true)) {
    throw new \InvalidArgumentException('Invalid sort column.');
}
$stmt = $pdo->prepare("SELECT * FROM users ORDER BY `{$_GET['sort']}` ASC");
```

### Suppress error output in production

```ini
display_errors = Off
log_errors     = On
error_log      = /var/log/php/errors.log
```

---

## 5. Common Misconceptions

### "Escaping is enough"

`mysqli_real_escape_string()` is **not** equivalent to prepared statements:
- Only works if the connection charset is set correctly — one missed `set_charset()` call and multibyte tricks bypass it.
- Does nothing for numeric contexts (`WHERE id = $escaped_id` without quotes is still injectable).
- It's opt-in — one missed call anywhere in a large codebase is a vulnerability.

### "I'm using an ORM so I'm safe"

Mostly true, but raw escape hatches reintroduce the problem:

```php
// SAFE — uses bound parameters internally
User::where('email', $email)->first();

// UNSAFE — raw interpolation bypasses all ORM protection
User::whereRaw("email = '$email'")->first();

// SAFE — raw query with a binding
User::whereRaw('email = ?', [$email])->first();
```

### "htmlspecialchars() / strip_tags() will sanitise it"

Those are **HTML output encoding** functions for XSS prevention. They have zero bearing on SQL injection — and will corrupt legitimate data (e.g. `O'Brien` becomes `O&#039;Brien` in your database).

### "A WAF will block it"

WAFs can be bypassed by encoding variations and novel payloads. Fix the code — don't rely on an operational layer.

---

## Summary

| Approach | Safe? | Notes |
|---|---|---|
| `mysql_query()` with interpolation | No | Removed in PHP 7 |
| `mysqli_real_escape_string()` | Fragile | Encoding-dependent; one miss = vulnerable |
| PDO with `emulate_prepares=true` | Fragile | Falls back to escaping internally |
| **PDO with `emulate_prepares=false`** | **Yes** | **Recommended** |
| MySQLi prepared statements | **Yes** | MySQL-only, positional params |
| ORM query builder | **Yes** | Avoid `*Raw()` methods with interpolation |
| `htmlspecialchars()` before query | No | Wrong tool entirely |

**The non-negotiable rule:** never interpolate external data into a SQL string. Use a placeholder and let the driver handle protocol-level separation. Everything else is defense-in-depth on top of that single principle.
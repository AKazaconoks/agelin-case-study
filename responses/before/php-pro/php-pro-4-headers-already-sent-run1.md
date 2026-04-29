<!-- before / php-pro / php-pro-4-headers-already-sent / run 1 -->

**Duration**: 73.4s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 73.44s > 60s

---
Here is the full answer from the `php-pro` agent:

---

## Root Cause

HTTP requires all response headers be sent **before** any response body. PHP sends headers automatically on the **first byte of output**. Once any output has flushed, `header()`, `setcookie()`, and `session_start()` are too late — PHP emits the warning and the call is silently ignored.

The error message tells you exactly where output started:
```
headers already sent by (output started at /some/file.php:12)
```
Line 12 = where premature output originated. Line 23 = where you tried to send a header.

---

## Scenario 1: Whitespace or Content Before `<?php`

```php
   <?php   // <-- spaces before opening tag — already output!
header('Location: /dashboard');
```

**Fix:** Remove all whitespace before `<?php`. For pure-PHP files, **omit the closing `?>` tag entirely** (PSR-12 standard):

```php
<?php

declare(strict_types=1);

header('Location: /dashboard');
exit;
```

---

## Scenario 2: UTF-8 Byte Order Mark (BOM)

Some editors (old Notepad) prepend an invisible 3-byte BOM (`EF BB BF`) to UTF-8 files. PHP treats it as output.

**Diagnosis:** Error says output started at line 1, even though it looks clean.

**Fix:** Save files as **"UTF-8 without BOM"**. VS Code: status bar → "UTF-8" → "Save with Encoding" → UTF-8.

---

## Scenario 3: Output Before `header()` in the Same Script

```php
<?php
echo 'Checking...'; // flushes output
header('Location: /dashboard'); // Warning!
```

**Fix:** Never echo before headers. Use a logger (e.g. Monolog) instead.

---

## Scenario 4: Included Files That Produce Output

A closing `?>` tag followed by a newline in an included file counts as output:

```php
<?php // config.php
define('DB_HOST', 'localhost');
?> <!-- this newline = output -->
```

**Fix:** Remove all closing `?>` tags from pure-PHP files.

---

## Scenario 5: `session_start()` Called After Output

```php
<?php
echo '<html>';  // output here
session_start(); // Warning!
```

**Fix:** Call `session_start()` at the very top, before any output.

---

## Scenario 6: `ob_start()` as a Workaround

Output buffering delays sending to the client, so headers can still be set:

```php
<?php
ob_start();
echo 'Buffered — not sent yet';
header('Location: /somewhere'); // Works
exit;
```

This is legitimate for template engines, but **don't use it to mask a premature-output bug**.

---

## Scenario 7: PHP Error Output Displayed to Browser

If `display_errors = On` and PHP emits a notice/warning to the browser, that's output too.

**Fix:** In production, set `display_errors = Off` and `log_errors = On`.

---

## Correct Script Structure

```php
<?php

declare(strict_types=1);

session_start(); // Before any output

setcookie('theme', 'dark', time() + 86400, '/', secure: true, httponly: true, samesite: 'Lax');
header('Content-Type: text/html; charset=UTF-8');

// NOW it's safe to produce body output
?>
<!DOCTYPE html>
```

---

## Programmatic Diagnosis

```php
function redirectSafely(string $url): never
{
    if (headers_sent($file, $line)) {
        throw new \RuntimeException(
            sprintf('Cannot redirect: headers already sent in %s on line %d', $file, $line)
        );
    }
    header('Location: ' . $url);
    exit;
}
```

`headers_sent(string &$file, int &$line)` fills in exactly where output started — invaluable for debugging.

---

## Quick Diagnostic Checklist

1. Check line 1 of the file for whitespace before `<?php`
2. Confirm the file is **UTF-8 without BOM**
3. Search for any `echo`, `print`, `var_dump()`, or stray `?>` in included files
4. Ensure `session_start()` is the very first statement
5. Turn off `display_errors` in production, send errors to a log file
6. Use `headers_sent($file, $line)` at runtime to pinpoint the exact source
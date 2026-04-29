<!-- after / php-pro / php-pro-4-headers-already-sent / run 2 -->

**Duration**: 50.8s
**Strict pass**: false
**Timed out**: false
**Failure reason**: assertion failed

---
Here is the full answer from the `php-pro` agent:

---

## Why You Get "Headers Already Sent" — Complete Explanation and Fixes

### Root Cause

HTTP works by sending a **status line and headers first**, then the **body** (HTML, JSON, etc.). PHP buffers your `header()` and `setcookie()` calls and flushes them all at once just before the first byte of body output leaves the process. The moment any body output is sent, PHP closes the header window permanently. Any `header()` or `setcookie()` call after that point triggers this warning, and the call is silently ignored.

The error message tells you exactly where output started:

```
headers already sent by (output started at /some/file.php:12)
```

Line 12 is where output began. Line 23 is where you tried — too late — to send a header.

---

### Common Causes and Fixes

#### 1. Echo, print, or HTML before `header()`

```php
<?php
echo "Something"; // output starts here — line 1
header('Location: /dashboard'); // too late — line 2
```

**Fix:** Move all `header()` calls above any output.

```php
<?php
header('Location: /dashboard');
exit;
```

---

#### 2. Whitespace or a blank line before `<?php`

Any whitespace — even a single space or newline — before the opening tag is sent as body output. Same problem with a blank line *after* `?>` in an included file.

**Fix:** Remove the whitespace. For files that contain only PHP, **omit the closing `?>` entirely** — this is the PSR-12 standard and eliminates the trailing-whitespace trap completely:

```php
<?php
declare(strict_types=1);

// your code — no closing ?>
```

---

#### 3. UTF-8 BOM (Byte Order Mark)

A UTF-8 BOM is three invisible bytes (`EF BB BF`) some editors (notably Notepad on Windows) prepend to files. PHP sees them as body output before your first line of code runs.

**Fix:** Re-save the file as **"UTF-8 without BOM"**. In VS Code: bottom-right status bar → click "UTF-8 with BOM" → "Save with Encoding" → "UTF-8".

---

#### 4. A closing `?>` tag followed by whitespace in an included file

```php
// config.php
<?php
define('DB_HOST', 'localhost');
?>
          ← newline here is output
```

**Fix:** Delete the `?>` and the trailing whitespace. PSR-12 mandates omitting the closing tag in PHP-only files for exactly this reason.

---

#### 5. Error output or notices printed before `header()`

A PHP notice or warning is itself output:

```php
<?php
echo $undefinedVariable; // Notice: Undefined variable — this is output
header('Location: /');   // headers already sent
```

**Fix:** Fix the underlying code. Never suppress errors with `@` just to hide this symptom.

---

#### 6. The `ob_start()` / output buffering approach

PHP's output buffering captures body output in memory rather than sending it immediately:

```php
<?php
ob_start();

echo "some output"; // buffered, not sent yet
header('Set-Cookie: session=abc');
setcookie('user', 'alice');

ob_end_flush(); // now send everything: headers first, then the buffered body
```

This is a **tactical tool**, not a blanket fix. Wrapping your entire application in `ob_start()` to silence this warning without understanding the cause just hides real architectural problems.

---

### Definitive Checklist

| Check | What to look for |
|---|---|
| Whitespace before `<?php` | Any space, tab, or newline before the opening tag |
| Trailing `?>` | PHP-only files should not have a closing `?>` |
| BOM | Re-save as UTF-8 without BOM |
| `echo`/`print`/HTML above `header()` | Move header calls above all output |
| Included files with trailing whitespace after `?>` | Remove `?>` from all included PHP files |
| PHP notices/warnings printing before header calls | Fix the underlying notice, don't suppress it |

---

### Best Practices to Prevent This Permanently

- **Adopt a front-controller pattern.** All routing, auth checks, redirects, and cookie setting happen in a bootstrap phase before any template renders. Output is the last thing that happens.
- **Never use `?>` in PHP-only files.** Enforced by PHP-CS-Fixer, PHP_CodeSniffer, and Laravel Pint out of the box.
- **Turn on `display_errors` and `error_reporting(E_ALL)` in development.** Notices that print output will surface immediately.
- **Use a framework or PSR-7 response object.** Symfony's `Response`, Laravel's `Response`, and any PSR-7 implementation accumulate headers in memory and emit them in the correct order when you call `$response->send()` — making this entire class of error structurally impossible.
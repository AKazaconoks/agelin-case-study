<!-- after / php-pro / php-pro-4-headers-already-sent / run 3 -->

**Duration**: 72.1s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 72.05s > 60s

---
Here is the expert answer from the `php-pro` agent:

---

## Warning: Cannot modify header information — headers already sent

This is one of the most common PHP warnings, and it is almost always straightforward to fix once you understand *why* it exists.

---

### 1. Why PHP raises this warning: how HTTP works

HTTP is a protocol built on a strict rule: **response headers must be sent before the response body**. When a browser (or any HTTP client) makes a request, the server replies with a block of headers first, then a blank line, then the body:

```
HTTP/1.1 200 OK
Content-Type: text/html
Set-Cookie: session=abc123

<html>...
```

PHP sends headers lazily — they are held back until the first byte of body output is about to be flushed. The moment any character reaches the output buffer (or is flushed directly to the client), PHP finalises the headers and sends them. After that point, there is no way to inject more headers into the already-transmitted block.

`header()`, `setcookie()`, and `session_start()` all write HTTP headers. If you call any of them after output has started, PHP cannot comply and emits:

> Warning: Cannot modify header information — headers already sent by (output started at /some/file.php:12)

The parenthetical `(output started at ...)` is the most important part: it tells you *exactly where the premature output originated*, not just where `header()` was called.

---

### 2. Every common cause (and how to fix each one)

#### 2a. Whitespace or a newline before `<?php`

The single most frequent culprit. Any character — including an invisible space or newline — before the opening `<?php` tag is sent to the browser as body output.

```php
   <?php   // <-- there are spaces before the tag
header('Location: /dashboard');
```

**Fix:** make the very first bytes of every PHP file be `<?php` with nothing before them — no space, no blank line, no BOM.

```php
<?php
header('Location: /dashboard');
```

If a file is pure PHP (no inline HTML), omit the closing `?>` tag entirely. This prevents accidental trailing whitespace after the tag from causing the same problem in included files.

#### 2b. Output (`echo`, `print`, HTML) before `header()`

Any output sent before a `header()` call will trigger the warning.

```php
<?php
echo "Redirecting...";          // output sent here
header('Location: /dashboard'); // too late
```

```php
<?php
?>
<p>Hello!</p>  <!-- HTML output here -->
<?php
header('Content-Type: application/json'); // too late
```

**Fix:** reorganise your script so all `header()` / `setcookie()` / `session_start()` calls come before any output — including any HTML blocks and any `echo`/`print` statements.

#### 2c. HTML before the opening PHP tag (in mixed files)

In a template file that mixes HTML and PHP, the HTML comes first:

```html
<html>
<head><title>My page</title></head>
<?php
session_start();   // Warning: headers already sent
```

**Fix:** move `session_start()` and any other header-writing calls to a bootstrap file that is included *before* any HTML is emitted.

```php
<?php
session_start();
?>
<html>
```

#### 2d. UTF-8 BOM (Byte Order Mark)

Editors like older Notepad or misconfigured IDEs save UTF-8 files with a three-byte BOM (`EF BB BF`) prepended. PHP emits those bytes as body output before it even parses your script.

**How to detect it:**

```bash
hexdump -C yourfile.php | head -1
# look for: ef bb bf 3c 3f 70 68 70  (BOM then <?php)
```

**Fix:** re-save the file as **UTF-8 without BOM**. In VS Code: click the encoding indicator → "Save with Encoding → UTF-8". In Notepad++: Encoding → "UTF-8" (not "UTF-8 BOM").

#### 2e. Output inside included/required files

The `(output started at /some/file.php:12)` path may be a *different* file from the one containing `header()`. A common trap is trailing whitespace after `?>` in an included config file.

**Fix:** track down the file named in the error — the error message gives you the exact file and line. Remove trailing whitespace and preferably remove the closing `?>` tag from pure-PHP files entirely.

#### 2f. Error output acting as body output

If `display_errors = On` and a PHP error fires before your `header()` call, that error message counts as output.

**Fix:**

```ini
; php.ini
display_errors = Off
log_errors = On
error_log = /var/log/php_errors.log
```

---

### 3. How to read the error message

```
Warning: Cannot modify header information - headers already sent
by (output started at /var/www/html/config.php:7)
in /var/www/html/index.php on line 34
```

| Part | Meaning |
|---|---|
| `output started at /var/www/html/config.php:7` | **Go here first.** This is where the premature output originated. |
| `in /var/www/html/index.php on line 34` | This is where `header()` was called — usually not the problem. |

Always fix the *output started at* location, not the `header()` line.

---

### 4. Output buffering as a workaround (`ob_start()`)

PHP's output buffering captures all output in memory so no body bytes are actually transmitted yet, keeping `header()` calls valid:

```php
<?php
ob_start();

echo "something";           // captured in buffer, not sent
header('Location: /other'); // still works
ob_end_clean();
exit;
```

Enable globally in `php.ini`:

```ini
output_buffering = 4096
```

> **Note:** `ob_start()` is a legitimate tool for template engines and response manipulation. However, **do not use it as a lazy fix for misplaced output** — it masks the structural problem. Fix the root cause wherever possible.

---

### 5. Quick diagnostic checklist

1. Read the `(output started at file:line)` part — go to that exact file and line.
2. Check for whitespace or a newline **before** `<?php` in that file.
3. Check for a **UTF-8 BOM** using a hex editor or your IDE's encoding indicator.
4. Look for any `echo`, `print`, `var_dump`, or HTML snippets **above** the first `header()` call in the entire call stack.
5. Confirm all `include`d/`require`d files have no trailing whitespace after `?>` — or better, no closing `?>` at all.
6. Disable `display_errors` so PHP error messages don't themselves become premature output.
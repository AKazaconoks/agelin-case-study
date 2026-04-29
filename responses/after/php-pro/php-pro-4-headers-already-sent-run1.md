<!-- after / php-pro / php-pro-4-headers-already-sent / run 1 -->

**Duration**: 79.6s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 79.59s > 60s

---
Here is the php-pro agent's complete answer:

---

## "Headers already sent" in PHP — complete explanation and fix guide

### 1. Why the error occurs

HTTP requires response headers to be sent before the response body. In PHP, the first time **any content reaches the output stream** — even a single space or newline — PHP automatically flushes the HTTP headers. After that flush, calling `header()`, `setcookie()`, or `session_start()` is too late. PHP emits the warning telling you exactly where the premature output originated (`output started at`) and where the failed header call lives.

**The key rule:** zero bytes may reach the client before any `header()`, `setcookie()`, or `session_start()` call.

---

### 2. Every common source of premature output

**a) Whitespace or a newline before `<?php`**

```php
   <?php          // ← three spaces before the opening tag
header('Location: /dashboard');
```

Anything before `<?php` is treated as literal output.

**b) The UTF-8 BOM (Byte Order Mark)**

When a file is saved as "UTF-8 with BOM", the editor prepends the three invisible bytes `\xEF\xBB\xBF`. PHP sends those as output before it ever sees your `<?php`. **Fix:** save all PHP files as **UTF-8 without BOM**.

**c) `echo`, `print`, HTML, or heredoc before the call**

```php
<?php
echo "Logged in!";          // output already sent
header('Location: /home');  // too late
```

```php
<html>                      <!-- HTML output before PHP block -->
<?php
header('Content-Type: application/json');
```

**d) A closing `?>` tag followed by whitespace or a newline**

```php
<?php
// ... code ...
?>
                             ← this blank line is output
<?php
header('X-Custom: value');  // fails
```

**Fix:** omit the closing `?>` tag entirely in pure-PHP files. PSR-12 mandates this.

**e) An included/required file that produces output**

The `output started at` filename in the warning points to the actual origin, which may be deep in an included file.

**f) Error output displayed as body content**

If `display_errors = On` and PHP encounters a notice/warning earlier in the script, that error message is itself output. Fix the upstream error, or set `display_errors = Off` / `log_errors = On` for production.

---

### 3. Finding and fixing the issue

**Read the warning carefully** — it gives you two locations:

```
Warning: Cannot modify header information - headers already sent
    by (output started at /var/www/app/includes/config.php:3)   ← origin
    in /var/www/app/login.php on line 47                        ← the header() call
```

Open the file at the "output started at" location. That is where the output began.

**Fix checklist:**

1. Check every file in the include chain for a BOM (`file -i filename.php` on Linux, or check encoding in your editor).
2. Search for any content outside PHP tags in included files.
3. Remove all closing `?>` tags from pure-PHP files.
4. Ensure `header()`, `setcookie()`, and `session_start()` are called before any output.

**Clean pattern:**

```php
<?php declare(strict_types=1);

// No whitespace above; no closing ?> at end of file.

session_start();
header('Content-Security-Policy: default-src \'self\'');

require __DIR__ . '/views/layout.php';
```

---

### 4. Output buffering — workaround and when it's appropriate

`ob_start()` captures output into an in-memory buffer instead of sending it to the client. While the buffer is active, PHP hasn't transmitted any headers yet, so `header()` and `setcookie()` still work.

```php
<?php declare(strict_types=1);

ob_start();

echo 'some output that would normally prevent headers';

header('Location: /somewhere');  // works — nothing was sent yet
setcookie('user', 'alice', time() + 3600);

ob_end_flush(); // flush buffer (headers go first, then body)
```

**When it's the right tool:**
- Template/view layers that build a full page before deciding on headers.
- Legacy codebases where restructuring output order would be a large, risky change.
- Capturing output of third-party code you can't modify.

**When it's the wrong tool:**
- Masking a genuine structural problem — output produced in the wrong layer. `ob_start()` as a blanket fix for a stray BOM or `echo` is technical debt. The real fix is to push all header calls above the output.

---

### 5. PHP 8.x-specific notes

- **`declare(strict_types=1)` + BOM:** A BOM before `<?php` causes a fatal error on the `declare` statement, on top of the headers problem — another reason to eliminate BOMs.
- **Fibers (PHP 8.1):** Output from a Fiber before the caller calls `header()` causes the same error. The same rule applies regardless of execution context.
- **Introspection:** Use `headers_sent($file, $line)` to programmatically detect the problem in debugging utilities:

```php
if (headers_sent($file, $line)) {
    throw new \LogicException(
        sprintf('Headers already sent in %s on line %d', $file, $line)
    );
}
```

---

### Quick reference

| Symptom | Likely cause | Fix |
|---|---|---|
| Error points to line 1 of an included file | UTF-8 BOM | Re-save file as UTF-8 without BOM |
| Error points to a blank line after `?>` | Trailing newline after closing tag | Remove the `?>` tag |
| Error points to an `echo` or `print` | Output before `header()` | Move header calls above output |
| Error points inside a `require`d file | Stray output in included file | Fix or buffer the included file |
| Error points to a `session_start()` call | Same root causes | Same fixes apply |
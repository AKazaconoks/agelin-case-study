<!-- before / php-pro / php-pro-4-headers-already-sent / run 2 -->

**Duration**: 80.8s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 80.76s > 60s

---
Here is the full answer from the `php-pro` agent:

---

## Understanding "Headers Already Sent" in PHP

### 1. Root Cause

The HTTP protocol requires that headers be sent **before** the response body. PHP buffers headers and sends them the moment any output is flushed to the client. Once that happens, calling `header()`, `setcookie()`, or `session_start()` is too late.

**The critical rule:** any byte sent to the output stream before a `header()` call triggers this error — even a single space or newline outside PHP tags.

---

### 2. All Common Causes

**Cause 1: Explicit output before `header()`**
```php
<?php
echo "Something"; // Output sent here
header('Location: /dashboard'); // Too late — fatal warning
```

**Cause 2: Whitespace or newlines before `<?php`**
```php
   <?php   // <-- leading space sends whitespace output
header('Location: /home');
```
Or a blank line after a closing `?>` tag. **Fix: omit the closing `?>` tag in PHP-only files** (PSR-12 mandates this).

**Cause 3: UTF-8 BOM (Byte Order Mark)** — the trickiest cause, invisible in most editors. When a file is saved as "UTF-8 with BOM," three invisible bytes (`0xEF 0xBB 0xBF`) are prepended, which PHP treats as output.

```bash
# Detect BOM on Linux/macOS
hexdump -C myfile.php | head -1
# Look for: ef bb bf at the start

# Strip BOM from all PHP files
find /path/to/project -name "*.php" -exec sed -i '1s/^\xEF\xBB\xBF//' {} +
```

**Cause 4: Errors/notices printed before `header()`** — a `Notice` or `Warning` displayed before your `header()` call IS output. Fix the underlying notice and set `display_errors = Off` in production.

**Cause 5: `include`/`require` files with output or BOM** — the rule applies across all included files. Check every file in the include chain.

**Cause 6: `session_start()` after output** — same rule applies; call it before any output.

---

### 3. Diagnosing the Exact Location

The error message tells you everything:
```
Warning: Cannot modify header information - headers already sent
by (output started at /some/file.php:12) in /some/file.php on line 23
```

- **"output started at ... line 12"** → Go here first. This is where the bug is.
- **"in ... line 23"** → This is the `header()` call. This is NOT where the bug is.

> When "output started" points to **line 1**, you almost certainly have a BOM.

---

### 4. Concrete Fixes

**Fix 1: Output buffering** (short-term / legacy code — a band-aid, not a real fix):
```php
<?php
ob_start();
// ... existing code with accidental output ...
header('Location: /dashboard');
ob_end_clean();
exit;
```

**Fix 2: Remove closing PHP tags** in all PHP-only files:
```php
<?php
declare(strict_types=1);

$config = ['debug' => false];
// No closing ?> tag
```

**Fix 3: Strip BOM** — re-save files as "UTF-8 without BOM" in your editor. In `.editorconfig`:
```ini
[*.php]
charset = utf-8
```

**Fix 4: Move all `header()` calls before any output:**
```php
<?php
declare(strict_types=1);

session_start(); // Headers at the very top

if (!isset($_SESSION['user'])) {
    header('Location: /login');
    exit; // Always exit after a redirect
}

// Only now begin output
?>
<!DOCTYPE html>
```

**Fix 5: Use a response abstraction** (modern PHP/framework approach — eliminates the problem architecturally):
```php
// Laravel
return redirect()->route('dashboard');

// PSR-7
return new Response(200, ['Content-Type' => 'application/json'], $body);
```

---

### 5. Best Practices

- **Always omit the closing `?>` tag** in PHP-only files (PSR-12 requirement).
- **Use `declare(strict_types=1)`** at the top of every file.
- **Set `display_errors = Off` + `log_errors = On`** in production `php.ini`.
- **Configure your editor** to save as UTF-8 without BOM and show invisible characters.
- **Run PHPStan (level 9) and PHP_CodeSniffer (PSR-12)** to catch issues statically.
- **Never call `header()` directly** in application code — use a framework response object instead.

---

### Quick Diagnosis Checklist

1. Look at the **"output started at"** location — not the `header()` line.
2. If it points to line 1 → BOM is the likely culprit.
3. Check for whitespace/HTML before `<?php` in the file and all includes.
4. Check for a closing `?>` followed by any whitespace/newlines.
5. Check for any `echo`, `print`, or debug output earlier in the script.
6. Ensure `session_start()` is before any output.
7. Add `ob_start()` at the very top as a temporary diagnostic — if the error disappears, the buffered output is your clue.
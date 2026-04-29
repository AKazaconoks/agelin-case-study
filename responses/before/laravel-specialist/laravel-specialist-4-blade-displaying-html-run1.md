<!-- before / laravel-specialist / laravel-specialist-4-blade-displaying-html / run 1 -->

**Duration**: 39.3s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the answer from the Laravel specialist:

---

## Why `{{ }}` Escapes Output

Blade's double curly brace syntax `{{ $text }}` is **not** a simple `echo` wrapper. Under the hood, Laravel compiles it to:

```php
<?php echo e($text); ?>
```

The `e()` helper calls `htmlspecialchars($value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8')`, converting `<`, `>`, `"`, and `'` into their HTML entities. That's why your browser shows raw tag text instead of rendered HTML — this is an **intentional security default** against XSS.

---

## The Fix: `{!! !!}`

Use the double exclamation mark syntax to render unescaped HTML:

```blade
{!! $text !!}
```

This compiles to a plain `echo $text;`. So:

```blade
{{-- Escaped — renders raw tag text (what you have now) --}}
{{ $text }}

{{-- Unescaped — renders actual HTML (what you want) --}}
{!! $text !!}
```

---

## Security Warning

`{!! !!}` bypasses Laravel's XSS protection entirely. **Never use it with user-supplied input.** Malicious content like `<script>document.location='...'</script>` would execute in every visitor's browser.

If the HTML originates from user input, sanitise it first with a library like [`mews/purifier`](https://github.com/mewebstudio/Purifier) (a Laravel wrapper for HTMLPurifier):

```bash
composer require mews/purifier
```

```php
$safeHtml = clean($userProvidedHtml);
```

```blade
{!! $safeHtml !!}
```

---

## Quick Reference

| Syntax | Escapes? | Use when |
|---|---|---|
| `{{ $var }}` | Yes | All user-provided or untrusted content |
| `{!! $var !!}` | No | Trusted, application-generated HTML or pre-sanitised content |

Default to `{{ }}`. Reach for `{!! !!}` only when you have a concrete reason to trust the content.
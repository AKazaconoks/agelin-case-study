<!-- before / laravel-specialist / laravel-specialist-4-blade-displaying-html / run 3 -->

**Duration**: 34.8s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the answer from the Laravel specialist:

---

## Why `{{ }}` Escapes HTML

The double curly brace syntax `{{ $text }}` is intentionally designed to escape HTML. Blade compiles it to:

```php
<?php echo htmlspecialchars($text, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'); ?>
```

Characters like `<`, `>`, `"` are converted to HTML entities — so your tags become visible text instead of rendered markup. This is a deliberate XSS protection feature.

---

## The Correct Syntax: `{!! !!}`

Use double exclamation marks to render raw, unescaped HTML:

```blade
{!! $text !!}
```

Blade compiles this to a bare `echo` with no escaping:

```php
<?php echo $text; ?>
```

---

## Security Considerations

`{!! !!}` is a sharp tool. **Only use it when you fully trust the content source.**

**Safe to use with:**
- HTML you generated yourself in application code
- Output from a trusted sanitizing package (e.g., a Markdown parser)
- Content written exclusively by trusted administrators

**Dangerous with:**
- Any end-user submitted content (form inputs, comments, bios)
- Content from external APIs or third-party sources
- Database content that originated from user input without sanitization

### Sanitizing user HTML before rendering

If you need to render user-supplied HTML (e.g., from a WYSIWYG editor), sanitize it first with `mews/purifier`:

```bash
composer require mews/purifier
```

```php
use Mews\Purifier\Facades\Purifier;

$safeText = Purifier::clean($userSuppliedHtml);
```

```blade
{!! $safeText !!}
```

---

## Summary

| Syntax | Escapes HTML | Use Case |
|--------|-------------|----------|
| `{{ $text }}` | Yes | Default — all untrusted/user content |
| `{!! $text !!}` | No | Trusted HTML only — your own generated markup |

Default to `{{ }}` for everything, and only reach for `{!! !!}` when you know the content is safe or has been sanitized.
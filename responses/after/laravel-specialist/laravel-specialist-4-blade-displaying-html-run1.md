<!-- after / laravel-specialist / laravel-specialist-4-blade-displaying-html / run 1 -->

**Duration**: 25.6s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here's the answer from the Laravel specialist:

---

**Why `{{ }}` escapes HTML**

Blade's double-curly-brace syntax is equivalent to `<?php echo htmlspecialchars($text, ENT_QUOTES, 'UTF-8'); ?>`. It intentionally escapes HTML entities before output. This is the safe default to prevent XSS attacks — angle brackets, quotes, and ampersands are converted to HTML entities so they display as literal characters rather than being interpreted as markup.

**The correct syntax for unescaped HTML**

Use double exclamation marks instead:

```blade
{!! $text !!}
```

This outputs the string raw with no escaping, so the browser renders it as actual HTML.

| Syntax | Equivalent PHP | Escapes HTML? |
|--------|----------------|---------------|
| `{{ $text }}` | `echo htmlspecialchars($text)` | Yes (safe default) |
| `{!! $text !!}` | `echo $text` | No |

**Security warning**

Only use `{!! !!}` when you fully control or have already sanitized the HTML. If the string comes from user input, an attacker can inject arbitrary JavaScript. Consider sanitizing with a package like [`mews/purifier`](https://github.com/mewebstudio/Purifier) (a Laravel wrapper for HTMLPurifier):

```blade
{!! clean($text) !!}
```

**Rule of thumb:** Use `{{ }}` everywhere by default, and only reach for `{!! !!}` when the content is trusted or sanitized.
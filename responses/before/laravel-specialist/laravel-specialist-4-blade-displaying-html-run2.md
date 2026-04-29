<!-- before / laravel-specialist / laravel-specialist-4-blade-displaying-html / run 2 -->

**Duration**: 23.5s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
## Rendering Unescaped HTML in Laravel Blade

The issue is that `{{ }}` in Blade **intentionally escapes HTML entities** — it is equivalent to `echo htmlspecialchars($value)`, which is why your tags appear as raw text instead of rendered markup.

**Use `{!! !!}` for unescaped output:**

```blade
{!! $text !!}
```

This renders the string as real HTML, matching the behavior of a bare `echo`.

---

### Why `{{ }}` escapes output

Blade's double-curly syntax exists as a security safeguard. It passes every value through `htmlspecialchars()` before printing, so user-supplied input cannot inject executable `<script>` tags or other malicious markup. This is the correct default for any value originating from user input.

`{!! !!}` bypasses that escaping entirely, writing the raw string straight into the page.

---

### Security consideration (XSS)

Only use `{!! !!}` when you have **full control over and trust in the content**. If `$text` contains anything a user typed or uploaded, you are opening a cross-site scripting (XSS) vulnerability.

If you need to allow a controlled subset of HTML from user input (e.g. a rich-text editor), run the value through a dedicated HTML sanitizer such as [HTML Purifier](http://htmlpurifier.org/) or the [`mews/purifier`](https://github.com/mewebstudio/Purifier) Laravel package before rendering it with `{!! !!}`.

---

### Quick reference

| Syntax | Escapes HTML | Use when |
|--------|-------------|----------|
| `{{ $var }}` | Yes | User-supplied or untrusted content |
| `{!! $var !!}` | No | Trusted HTML you control |
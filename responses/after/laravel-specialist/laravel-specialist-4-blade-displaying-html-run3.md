<!-- after / laravel-specialist / laravel-specialist-4-blade-displaying-html / run 3 -->

**Duration**: 29.2s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
## Why `{{ }}` Escapes Your HTML

Blade's `{{ }}` syntax automatically passes output through `htmlspecialchars()` before rendering. This is intentional — it protects against XSS attacks by converting characters like `<` and `>` into their HTML entity equivalents. So `<p><strong>Lorem</strong></p>` becomes the literal string `&lt;p&gt;&lt;strong&gt;Lorem&lt;/strong&gt;&lt;/p&gt;` in the browser.

`echo()` in plain PHP has no such protection, which is why it renders the HTML directly.

## The Correct Syntax: `{!! !!}`

To render unescaped HTML, use Blade's unescaped syntax:

```blade
{!! $text !!}
```

This outputs the string as-is, allowing the browser to interpret the HTML tags.

**Full example:**

```php
// Controller
$text = '<p><strong>Lorem</strong> ipsum dolor <img src="images/test.jpg"></p>';
return view('your.view', compact('text'));
```

```blade
{{-- Escaped (renders as raw string — NOT what you want here) --}}
{{ $text }}

{{-- Unescaped (renders as HTML — correct) --}}
{!! $text !!}
```

## Security Warning

Only use `{!! !!}` when you fully trust and control the source of the string. If the content comes from user input (form fields, database records written by users, etc.) and is rendered unescaped, you open the door to XSS attacks — a malicious user could inject `<script>alert('xss')</script>` and have it execute in other users' browsers.

If you need to render user-supplied HTML safely, run it through a sanitizer such as [HTML Purifier](http://htmlpurifier.org/) or the `mews/purifier` Laravel package before outputting with `{!! !!}`.
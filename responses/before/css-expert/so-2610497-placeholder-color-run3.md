<!-- before / css-expert / so-2610497-placeholder-color / run 3 -->

**Duration**: 42.1s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the answer from the CSS expert:

---

The CSS you provided doesn't work because styling placeholder text requires **special pseudo-elements**, not attribute selectors. The `placeholder` attribute creates a virtual element that needs to be targeted with specific pseudo-element selectors.

## The Solution

Use the `::placeholder` pseudo-element. For maximum compatibility across browsers, include all vendor-prefixed variants:

```css
/* Modern standard (current browsers) */
::placeholder {
    color: red;
    opacity: 1; /* Firefox default opacity is 0.54 */
}

/* Webkit browsers (Chrome, Safari, Edge) */
::-webkit-input-placeholder {
    color: red;
}

/* Firefox 4-18 */
:-moz-placeholder {
    color: red;
    opacity: 1;
}

/* Firefox 19+ */
::-moz-placeholder {
    color: red;
    opacity: 1;
}

/* Internet Explorer 10+ */
:-ms-input-placeholder {
    color: red;
}

/* Edge (legacy) */
::-ms-input-placeholder {
    color: red;
}
```

## Key Points

1. **Use `::placeholder`** — This is the modern standard supported by all current browsers.

2. **Set `opacity: 1`** — Firefox applies a default opacity of `0.54` to placeholders, so setting it explicitly ensures a consistent color.

3. **Cannot group vendor-prefixed selectors** — You must declare each one in its own rule block. Browsers discard an entire rule if they encounter an unrecognized selector in the group.

4. **Limited styleable properties** — Only certain CSS properties work on placeholders: `color`, `font`, `background`, `opacity`, `letter-spacing`, `word-spacing`, `text-decoration`, `text-transform`, `line-height`, `text-indent`, and `vertical-align`.

## Browser Support

| Selector | Browsers |
|---|---|
| `::placeholder` | Chrome 57+, Firefox 51+, Safari 10.1+, Edge 79+ |
| `::-webkit-input-placeholder` | Chrome, Safari, older Edge |
| `:-moz-placeholder` | Firefox 4–18 |
| `::-moz-placeholder` | Firefox 19+ |
| `:-ms-input-placeholder` | IE 10+, legacy Edge |

For modern development, `::placeholder { color: red; opacity: 1; }` is usually sufficient on its own.
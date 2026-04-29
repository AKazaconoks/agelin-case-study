<!-- before / css-expert / so-2610497-placeholder-color / run 1 -->

**Duration**: 31.4s
**Strict pass**: false
**Timed out**: false
**Failure reason**: assertion failed

---
## Why Your CSS Doesn't Work

The selectors `input[placeholder]`, `[placeholder]`, and `*[placeholder]` target the **input element** that has a placeholder attribute — not the placeholder text itself. Placeholder text lives in a separate rendering context that requires special pseudo-elements.

## The Correct Approach

```css
/* Modern standard — all current browsers */
::placeholder {
    color: red;
    opacity: 1; /* Firefox reduces opacity by default */
}

/* Legacy browser support */
::-webkit-input-placeholder { /* Chrome/Safari/Edge (old) */
    color: red;
}

::-moz-placeholder { /* Firefox 19+ */
    color: red;
    opacity: 1;
}

:-ms-input-placeholder { /* IE 10-11 */
    color: red;
}

:-moz-placeholder { /* Firefox 18- */
    color: red;
    opacity: 1;
}
```

## Working Example

```html
<input type="text" placeholder="This text will be red">
```

```css
::placeholder {
    color: red;
    opacity: 1;
    font-style: italic;
}
```

## Key Notes

| Selector | Target |
|---|---|
| `::placeholder` | Modern standard (Chrome 57+, FF 51+, Safari 10.1+) |
| `::-webkit-input-placeholder` | Older WebKit/Chrome/Safari |
| `::-moz-placeholder` | Firefox 19+ |
| `:-ms-input-placeholder` | IE 10–11 |

**Firefox gotcha:** Firefox applies `opacity: 0.54` to placeholder text by default. Always set `opacity: 1` explicitly, otherwise your color will appear washed out even with the correct selector.

For modern projects, `::placeholder` alone is sufficient. Include the vendor-prefixed versions only if you need to support older browsers.
<!-- before / css-expert / so-2610497-placeholder-color / run 2 -->

**Duration**: 34.5s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here's the answer from the CSS expert:

---

## Why Your Current CSS Doesn't Work

Your selectors (`input[placeholder]`, `[placeholder]`, `*[placeholder]`) target elements that *have* a `placeholder` attribute, but not the placeholder text itself. That text is rendered as a **pseudo-element** inside the input.

---

## Modern Solution

Use the `::placeholder` pseudo-element:

```css
input::placeholder {
    color: red;
}
```

---

## Full Cross-Browser Solution

You need separate rules for each vendor prefix — they **cannot be grouped** (browsers discard the whole rule if any selector is unrecognized):

```css
/* Modern browsers (Chrome 57+, Firefox 51+, Safari 10.1+, Edge 79+) */
input::placeholder {
    color: red;
    opacity: 1; /* Required for Firefox */
}

/* WebKit (older Chrome/Safari) */
input::-webkit-input-placeholder {
    color: red;
}

/* Firefox 19+ */
input::-moz-placeholder {
    color: red;
    opacity: 1;
}

/* Firefox 18- */
input:-moz-placeholder {
    color: red;
    opacity: 1;
}

/* IE 10+ */
input:-ms-input-placeholder {
    color: red;
}
```

---

## Key Caveats

1. **Firefox opacity**: Firefox applies `opacity: 0.54` to placeholders by default. Set `opacity: 1` explicitly or your color will appear washed out.

2. **No selector grouping**: Each prefixed rule must be written separately — mixing them in one rule block breaks all of them.

3. **Limited properties**: Only certain CSS properties work on placeholder pseudo-elements (color, font, text-decoration, etc.). Layout properties like `margin` or `padding` are ignored.

---

For modern apps targeting current browsers, `input::placeholder { color: red; }` alone is sufficient.
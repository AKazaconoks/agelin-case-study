<!-- after / css-expert / so-2610497-placeholder-color / run 3 -->

**Duration**: 24.0s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
**Why the original approach doesn't work:**

The attribute selector `input[placeholder]` targets the `<input>` element itself — it only styles the element's own text (i.e., what the user types). The placeholder text is rendered internally by the browser as pseudo-element content, not as part of the element's text node, so `color` on the element has no effect on it.

**The fix — use `::placeholder` pseudo-elements:**

```css
/* Modern standard — all evergreen browsers */
input::placeholder {
    color: red;
}

/* Legacy vendor-prefixed fallbacks */
input::-webkit-input-placeholder { /* Chrome/Safari/Edge (old) */
    color: red;
}

input::-moz-placeholder {          /* Firefox 19+ */
    color: red;
}

input:-ms-input-placeholder {      /* IE 10–11, Edge Legacy */
    color: red;
}

input:-moz-placeholder {           /* Firefox 18 and below */
    color: red;
}
```

**Key notes:**
- `::placeholder` is the W3C standard and works in all modern browsers — the vendor-prefixed variants are only needed if you must support legacy browsers (IE, old Firefox, old Chrome).
- Don't combine the selectors into one rule — browsers will drop the entire rule if they encounter any selector they don't recognize. Keep them separate.
- No `!important` needed; the pseudo-element selectors have appropriate specificity on their own.
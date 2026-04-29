<!-- after / css-expert / so-2610497-placeholder-color / run 2 -->

**Duration**: 21.4s
**Strict pass**: false
**Timed out**: false
**Failure reason**: assertion failed

---
The css-expert agent's answer:

---

The problem is that your selectors target the **input element that has a placeholder attribute**, not the **placeholder text itself**. Placeholder content is rendered via a browser-internal pseudo-element, so you must target it directly.

**Correct cross-browser CSS:**

```css
/* Modern standard (Chrome 57+, Firefox 51+, Safari 10.1+, Edge 12+) */
input[type=text]::placeholder {
    color: red;
}

/* Older WebKit (Safari, Chrome < 57) */
input[type=text]::-webkit-input-placeholder {
    color: red;
}

/* Firefox 19–50 */
input[type=text]::-moz-placeholder {
    color: red;
}

/* IE 10–11 / legacy Edge */
input[type=text]:-ms-input-placeholder {
    color: red;
}
```

**Why your code didn't work:**

`input[placeholder]` selects the `<input>` element that *has* a `placeholder` attribute — it styles the input itself (border, background, text the user types, etc.). The grey placeholder text is rendered separately inside a pseudo-element that only responds to `::placeholder` and its vendor-prefixed variants.

**Notes:**
- Drop `!important` — placeholder pseudo-elements have low specificity and don't need it.
- For modern projects, `::placeholder` alone is sufficient. Add the prefixed versions only if you need to support older browsers.
- These rules also apply to `<textarea>` placeholders, not just `input[type=text]`.
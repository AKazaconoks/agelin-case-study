<!-- after / css-expert / so-2610497-placeholder-color / run 1 -->

**Duration**: 22.1s
**Strict pass**: false
**Timed out**: false
**Failure reason**: assertion failed

---
Here's the answer from the CSS expert:

---

The attribute selector `[placeholder]` targets the **input element itself**, not its placeholder text. Placeholder text is rendered by the browser as a special visual hint, separate from the input's content — so `color` on the element won't affect it.

You need browser-specific **pseudo-elements**:

```css
/* Modern — all evergreen browsers */
input::placeholder {
  color: red;
  opacity: 1; /* Firefox defaults to 0.54 — override for consistency */
}

/* Legacy prefixed versions (only if supporting old browsers) */
input::-webkit-input-placeholder { /* Chrome, Safari, older Edge */
  color: red;
}

input::-moz-placeholder { /* Firefox 19+ */
  color: red;
  opacity: 1;
}

input:-moz-placeholder { /* Firefox 18 and below */
  color: red;
  opacity: 1;
}

input:-ms-input-placeholder { /* IE 10-11 / Legacy Edge */
  color: red;
}
```

**Key points:**
- `::placeholder` is the standard and works in all modern browsers (Chrome, Firefox, Edge, Safari).
- Firefox historically applies `opacity: 0.54` to placeholder text, so adding `opacity: 1` ensures your color renders correctly there.
- The legacy prefixed pseudo-elements are only necessary for IE 10-11 or very old browser versions.
<!-- after / css-expert / so-114543-horizontally-center-element / run 2 -->

**Duration**: 18.4s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here's the answer from the CSS expert:

---

**Modern approach — Flexbox (recommended):**

```css
#outer {
  display: flex;
  justify-content: center;
}
```

**Classic fallback — auto margins:**

```css
#inner {
  margin: 0 auto;
  width: max-content; /* or any explicit width */
}
```

**Which to reach for:** Use **Flexbox** (`display: flex` + `justify-content: center` on the parent) in modern browsers — it centers the child regardless of its width, with no need to declare one. The classic `margin: 0 auto` approach still works but requires the inner element to have a defined or intrinsic width (`max-content`, a fixed `px`/`%` value, etc.) so the browser has leftover space to split equally on both sides. Flexbox is simpler and more robust for the general case.
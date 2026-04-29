<!-- after / css-expert / so-1014861-parent-selector / run 1 -->

**Duration**: 24.8s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
**Pure CSS parent selectors do not exist in CSS Level 2**, and no traditional "parent selector" syntax (like the proposed `li < a.active`) has ever been part of any CSS spec.

---

**Modern CSS solution — `:has()` (CSS Level 4)**

```css
li:has(> a.active) {
    property: value;
}
```

This selects any `<li>` that has a direct child `<a class="active">`. It's the closest thing to a parent selector CSS offers, written from the parent's perspective.

**Browser support:** All modern browsers (Chrome 105+, Firefox 121+, Safari 15.4+). If you need to support older browsers, this won't work.

---

**Why there's no CSS Level 2 answer**

CSS selectors only cascade downward through the DOM — there is no mechanism in CSS 2 (or CSS 3) to traverse upward from a child to its parent. The `<` combinator you've written is not valid CSS.

---

**Workarounds if `:has()` isn't an option**

- **JavaScript** — add the `.active` class directly to the `<li>` via JS, then style `li.active` in CSS.
- **Theme the CMS module** — even a small template override to place `.active` on the `<li>` avoids this problem entirely at the source.
- **Inherit via custom properties** — set a CSS variable on `a.active` that a sibling/descendant can consume, though this doesn't help for styling the `<li>` background or border itself.

For any modern project, **`:has()`** is the clean, no-JS answer.
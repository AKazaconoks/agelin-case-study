<!-- after / css-expert / so-8865458-vertically-center-text / run 1 -->

**Duration**: 26.5s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the css-expert agent's answer:

---

**Best solution — Flexbox**

```css
#box {
  height: 170px;
  width: 270px;
  background: #000;
  font-size: 48px;
  color: #FFF;
  text-align: center;
  display: flex;
  align-items: center;
  justify-content: center;
}
```

- `display: flex` turns the div into a flex container
- `align-items: center` centers content **vertically** (cross axis)
- `justify-content: center` centers content **horizontally** (you can drop `text-align: center` since this handles it)

This works with any amount of text — single-line or wrapping — without needing to know the text height.

---

**Alternative approaches and trade-offs:**

| Approach | Code | Trade-off |
|---|---|---|
| **CSS Grid** | `display: grid; place-items: center` | Slightly more concise, same modern-browser support |
| **Line-height trick** | `line-height: 170px` | Only works for **single-line** text; breaks when text wraps |
| **Table-cell** | `display: table-cell; vertical-align: middle` | Older technique, less flexible; requires a wrapper |

**Recommendation:** Use the flexbox solution. It's the most robust, handles multi-line text, and is universally supported in modern browsers.
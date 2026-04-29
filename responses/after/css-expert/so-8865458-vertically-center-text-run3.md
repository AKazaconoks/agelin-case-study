<!-- after / css-expert / so-8865458-vertically-center-text / run 3 -->

**Duration**: 21.0s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
**The modern solution — use Flexbox:**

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

**How it works:** Adding `display: flex` turns the div into a flex container. `align-items: center` vertically centers the child content along the cross-axis, and `justify-content: center` centers it horizontally (making `text-align: center` redundant, though harmless to keep). This works reliably across all modern browsers and handles single-line and multi-line text gracefully.

**Notable alternatives:**
- **CSS Grid:** `display: grid; place-items: center;` — equally modern and even more concise, great choice too.
- **`line-height` trick:** Set `line-height` equal to the container height (e.g., `line-height: 170px`) — works only for single-line text.
- **`display: table-cell`** with `vertical-align: middle` — an older workaround that adds layout constraints.

Flexbox is the recommended approach for its flexibility and wide browser support.
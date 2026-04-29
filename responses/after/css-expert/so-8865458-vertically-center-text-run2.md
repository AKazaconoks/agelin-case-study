<!-- after / css-expert / so-8865458-vertically-center-text / run 2 -->

**Duration**: 17.4s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the css-expert's answer:

---

The best modern approach is to add **Flexbox** to your existing CSS:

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
}
```

**Why it works:** Setting `display: flex` makes `#box` a flex container, and `align-items: center` vertically centers its content along the cross-axis (vertical by default). Your existing `text-align: center` already handles horizontal centering. This works regardless of text length or line breaks — unlike older `line-height` hacks that only work for single-line text.

---

**Alternative — CSS Grid (most concise):**

```css
#box {
  height: 170px;
  width: 270px;
  background: #000;
  font-size: 48px;
  color: #FFF;
  display: grid;
  place-items: center;
}
```

`place-items: center` is shorthand for both `align-items: center` and `justify-items: center`, so you can drop `text-align: center` entirely. One line handles full centering in both axes.

Both Flexbox and Grid solutions have excellent browser support (all modern browsers). Flexbox is the conventional go-to; Grid's `place-items` is slightly more concise.
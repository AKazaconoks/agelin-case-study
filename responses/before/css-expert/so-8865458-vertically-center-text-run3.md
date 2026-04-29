<!-- before / css-expert / so-8865458-vertically-center-text / run 3 -->

**Duration**: 24.7s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here are the best modern approaches to vertically center text inside your `#box` div:

---

## 1. Flexbox (Recommended)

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

`align-items: center` handles vertical centering; `justify-content: center` centers horizontally (you can drop `text-align: center`).

---

## 2. CSS Grid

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

`place-items: center` is shorthand for both `align-items` and `justify-items`. Very concise.

---

## 3. Line-height (Single-line text only)

```css
#box {
  height: 170px;
  width: 270px;
  background: #000;
  font-size: 48px;
  color: #FFF;
  text-align: center;
  line-height: 170px;
}
```

Set `line-height` equal to the container height. Simple, but **breaks with multi-line text**.

---

## 4. Table-cell Display

```css
#box {
  height: 170px;
  width: 270px;
  background: #000;
  font-size: 48px;
  color: #FFF;
  text-align: center;
  display: table-cell;
  vertical-align: middle;
}
```

Makes the div behave like a table cell. Works for multi-line text but changes the element's display behavior, which can affect layout.

---

## Recommendation

**Use Flexbox.** It:
- Works for both single and multi-line text
- Has excellent browser support
- Doesn't alter the element's fundamental display behavior
- Is clean and maintainable
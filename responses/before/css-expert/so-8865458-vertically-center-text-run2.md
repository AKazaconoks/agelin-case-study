<!-- before / css-expert / so-8865458-vertically-center-text / run 2 -->

**Duration**: 25.2s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here's the answer from the CSS expert:

---

## Vertically Centering Text in a `<div>`

There are several approaches, ranked by recommendation for modern use:

---

### 1. Flexbox (Recommended)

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

- Works with dynamic/multi-line content
- Handles both horizontal and vertical centering together
- Excellent browser support (IE11+)

---

### 2. CSS Grid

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

- Most concise syntax (`place-items: center` replaces both axes at once)
- No IE support — fine for all modern projects

---

### 3. `line-height` (Single Line Only)

```css
#box {
  height: 170px;
  width: 270px;
  background: #000;
  font-size: 48px;
  color: #FFF;
  text-align: center;
  line-height: 170px; /* match container height */
}
```

- Simple, no display-type change
- **Breaks if text wraps** — only reliable for a single line of known text

---

### 4. `display: table-cell` (Legacy Fallback)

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

- Works even in very old browsers (pre-IE11)
- Handles multi-line text

---

### Bottom Line

**Use Flexbox.** It's the best balance of simplicity, flexibility, and browser support. It works whether your text is one line or wraps across several, and `align-items: center` + `justify-content: center` makes intent immediately clear.
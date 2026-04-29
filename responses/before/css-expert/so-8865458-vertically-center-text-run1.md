<!-- before / css-expert / so-8865458-vertically-center-text / run 1 -->

**Duration**: 25.8s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here are the best modern CSS solutions for vertically centering text in a `<div>`:

---

## 1. Flexbox (Recommended)

The most robust and widely-used modern solution:

```css
#box {
  height: 170px;
  width: 270px;
  background: #000;
  font-size: 48px;
  color: #FFF;
  display: flex;
  align-items: center;
  justify-content: center;
}
```

Works with any amount of text (single or multiple lines), has excellent browser support, and handles text wrapping automatically.

---

## 2. CSS Grid

Very concise with `place-items`:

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

---

## 3. Legacy Approaches (For Context)

**Table-cell method** (older but still reliable):
```css
#box {
  display: table-cell;
  vertical-align: middle;
  text-align: center;
}
```

**Line-height method** (single-line text only):
```css
#box {
  line-height: 170px; /* must match height */
  text-align: center;
}
```

---

## Recommendation

Use **Flexbox** for most cases. It's the most robust option, handles multi-line text gracefully, and has excellent browser support. CSS Grid (`place-items: center`) is a great shorthand if you're already using Grid for layout. Avoid the `line-height` trick — it breaks as soon as text wraps to a second line.
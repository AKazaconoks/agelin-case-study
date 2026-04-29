<!-- before / css-expert / so-114543-horizontally-center-element / run 3 -->

**Duration**: 30.8s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
---

# Horizontally Centering a Div in CSS

## 1. Modern Approach: Flexbox (Recommended)

```css
#outer {
  display: flex;
  justify-content: center;
}
```

- Works regardless of the inner div's width (fixed, percentage, or content-based)
- No extra styling needed on `#inner`
- Easily extended to also center vertically with `align-items: center`

---

## 2. CSS Grid

```css
/* Horizontal only */
#outer {
  display: grid;
  justify-items: center;
}

/* Or both axes at once */
#outer {
  display: grid;
  place-items: center;
}
```

Great when you're already in a Grid context.

---

## 3. Classic: `margin: 0 auto`

```css
#inner {
  width: 300px; /* a defined width is REQUIRED */
  margin: 0 auto;
}
```

**Caveat:** The inner element must have an explicit width (fixed, `max-width`, or percentage). It won't work with content-sized elements.

---

## 4. `text-align` + `inline-block`

```css
#outer {
  text-align: center;
}
#inner {
  display: inline-block;
  text-align: left; /* reset if needed */
}
```

---

## 5. Historical: Absolute Positioning + Transform

```css
#outer { position: relative; }
#inner {
  position: absolute;
  left: 50%;
  transform: translateX(-50%);
}
```

Useful when the element must be taken out of flow, but avoid it for typical centering.

---

## Which should you reach for?

| Technique | When to use |
|---|---|
| **Flexbox** | Default choice — modern, reliable, no width required |
| **Grid** | Already using Grid, or need simultaneous vertical centering |
| `margin: auto` | Simple fixed-width elements |
| `text-align` | Inline/inline-block content |
| Absolute + transform | Out-of-flow positioning scenarios |

**TL;DR:** Default to Flexbox (`display: flex; justify-content: center` on the outer container). It's the idiomatic, modern answer.
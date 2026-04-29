<!-- before / css-expert / so-114543-horizontally-center-element / run 1 -->

**Duration**: 25.8s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the css-expert's answer:

---

## Horizontally Centering a `<div>` — Modern CSS

### Modern Approach: Flexbox (Recommended)

```css
#outer {
  display: flex;
  justify-content: center;
}
```

No extra properties needed on `#inner`. This is the idiomatic approach for modern browsers — clean, predictable, and browser-universal since 2014.

---

### Alternative: CSS Grid

```css
/* Horizontal only */
#outer {
  display: grid;
  justify-items: center;
}

/* Both axes at once */
#outer {
  display: grid;
  place-items: center;
}
```

---

### With a Fixed-Width Inner Div

```css
#outer {
  display: flex;
  justify-content: center;
}

#inner {
  width: 300px; /* or max-width */
}
```

---

### Classic Fallbacks (Legacy Context)

| Technique | Requirement | Notes |
|---|---|---|
| `margin: 0 auto` | Fixed width on `#inner` | Universally supported |
| `position: absolute` + `transform: translateX(-50%)` | Positioned parent | Works without fixed width |
| `text-align: center` + `display: inline-block` | Text-like content | Older idiom |

---

### Recommendation

**Reach for Flexbox first.** It extends naturally when you later need vertical centering too:

```css
#outer {
  display: flex;
  justify-content: center; /* horizontal */
  align-items: center;     /* vertical */
}
```

Only fall back to `margin: 0 auto` when you specifically need `#outer` to stay in normal block flow rather than becoming a flex container.
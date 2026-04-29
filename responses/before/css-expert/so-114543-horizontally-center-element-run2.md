<!-- before / css-expert / so-114543-horizontally-center-element / run 2 -->

**Duration**: 24.7s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here's the css-expert agent's answer:

---

## How to Horizontally Center a Div

### Modern Approach: Flexbox (Recommended)

```css
#outer {
  display: flex;
  justify-content: center;
}
```

This is the idiomatic modern approach — explicit intent, minimal code, works in all contemporary browsers without knowing the inner element's width.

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

Reach for this when you're already working in a grid layout context.

---

### Legacy Approaches (Still Useful)

| Technique | Code | Caveat |
|---|---|---|
| `margin: auto` | `#inner { width: 300px; margin: 0 auto; }` | Requires a fixed width on the inner element |
| `text-align: center` | `#outer { text-align: center; } #inner { display: inline-block; }` | Inner element must be `inline` or `inline-block` |
| Absolute + transform | `left: 50%; transform: translateX(-50%)` | Removes element from normal flow |

---

### TL;DR

**Default to Flexbox.** It's the current standard — explicit, concise, and width-agnostic. Only reach for the legacy techniques if you have specific constraints (old browser support, fixed-width layouts, or out-of-flow positioning needs).
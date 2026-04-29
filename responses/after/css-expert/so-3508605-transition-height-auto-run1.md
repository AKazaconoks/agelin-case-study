<!-- after / css-expert / so-3508605-transition-height-auto / run 1 -->

**Duration**: 34.6s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here's the css-expert's answer:

---

The root cause is that CSS cannot interpolate to/from `height: auto` — the browser needs two concrete numeric values to animate between.

## Solution 1: `max-height` (widest browser support)

```css
#child0 {
  max-height: 0;
  overflow: hidden;
  background-color: #dedede;
  transition: max-height 0.3s ease;
}
#parent0:hover #child0 {
  max-height: 200px; /* any value safely larger than the content */
}
```

**Trade-off:** The easing curve is slightly inaccurate because it animates over the full `max-height` range, not the actual content height. Set `max-height` as close to the real content height as you can to minimize this.

---

## Solution 2: `grid-template-rows` (modern, precise easing)

```css
#parent0 {
  display: grid;
  grid-template-rows: 0fr;
  transition: grid-template-rows 0.3s ease;
}
#parent0:hover {
  grid-template-rows: 1fr;
}
#child0 {
  overflow: hidden;
  background-color: #dedede;
}
```

**Trade-off:** Requires making the parent a grid container, which may affect layout. Browser support is very good (Chrome 107+, Firefox 107+, Safari 16+).

---

## Solution 3: `@starting-style` (cutting-edge)

```css
#child0 {
  height: auto;
  overflow: hidden;
  background-color: #dedede;
  transition: height 0.3s ease allow-discrete;
}
@starting-style {
  #child0 { height: 0; }
}
```

**Trade-off:** Chrome 117+ / Firefox 129+ only — not suitable if you need broad support yet. This is the "correct" future solution.

---

**Recommendation:** Use **Solution 2** (`grid-template-rows`) for new projects — it animates with accurate easing and has solid modern browser support. Fall back to **Solution 1** (`max-height`) if you need IE/older-browser coverage.
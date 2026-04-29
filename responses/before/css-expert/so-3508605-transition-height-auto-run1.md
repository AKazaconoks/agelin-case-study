<!-- before / css-expert / so-3508605-transition-height-auto / run 1 -->

**Duration**: 65.8s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 65.75s > 60s

---
## Why `height: auto` Can't Be Transitioned

The root cause is that **CSS transitions require calculable start and end values**. `height: auto` is computed at render time — the browser doesn't know what pixel value to interpolate toward, so the transition is skipped entirely.

---

## Solution 1: `max-height` Technique (Most Compatible)

Animate `max-height` instead. Set it to `0` collapsed and a value larger than your content will ever need when expanded.

```css
#child0 {
  max-height: 0;
  overflow: hidden;
  background-color: #dedede;
  transition: max-height 0.3s ease-out;
}

#parent0:hover #child0 {
  max-height: 500px; /* larger than content will ever be */
}
```

**Trade-offs:**
- Wide browser support
- Simple to add
- Timing can feel slightly off if `max-height` is much larger than actual content (the easing spends time on invisible range)

---

## Solution 2: CSS Grid Technique (Modern — Recommended)

Transition `grid-template-rows` from `0fr` to `1fr`. This animates to the exact natural content height with perfect timing — no height estimation needed.

```css
.parent {
  display: grid;
  grid-template-rows: auto 0fr;
  transition: grid-template-rows 0.3s ease-out;
}

.parent:hover {
  grid-template-rows: auto 1fr;
}

.child {
  overflow: hidden; /* required — collapses the 0fr row */
  background-color: #dedede;
}
```

```html
<div class="parent">
  <h1>Hover me</h1>
  <div class="child">
    <div> <!-- inner wrapper needed for padding/content -->
      Some content<br>Some content<br>Some content<br>
    </div>
  </div>
</div>
```

**Trade-offs:**
- Perfect easing — animates to exactly the content's natural height
- No magic numbers
- Requires an inner wrapper div if you need padding on the content
- No IE11 support (fine for modern apps)

---

## Solution 3: `interpolate-size` / `calc-size` (Cutting Edge, Limited Support)

Chrome 129+ added native support for transitioning to keyword sizes:

```css
:root {
  interpolate-size: allow-keywords;
}

#child0 {
  height: 0;
  overflow: hidden;
  transition: height 0.3s ease-out;
}

#parent0:hover #child0 {
  height: auto; /* now actually animates! */
}
```

**Trade-offs:**
- The most intuitive API — it's exactly what you originally tried
- Not yet production-safe without a fallback (Chrome 129+ only as of early 2026)

---

## Recommended: Grid + max-height Fallback

```css
/* Fallback for older browsers */
.child {
  max-height: 0;
  overflow: hidden;
  background-color: #dedede;
  transition: max-height 0.3s ease-out;
}
.parent:hover .child {
  max-height: 500px;
}

/* Override with grid technique where supported */
@supports (grid-template-rows: 0fr) {
  .parent {
    display: grid;
    grid-template-rows: auto 0fr;
    transition: grid-template-rows 0.3s ease-out;
  }
  .parent:hover {
    grid-template-rows: auto 1fr;
  }
  .child {
    max-height: none;
    transition: none;
  }
}
```

The **CSS Grid approach** is the best modern solution — it gives you a smooth, perfectly-timed slide with no JavaScript and no guessing at magic `max-height` values. Use `max-height` as a fallback if you need legacy browser support.
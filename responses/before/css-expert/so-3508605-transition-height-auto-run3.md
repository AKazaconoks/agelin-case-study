<!-- before / css-expert / so-3508605-transition-height-auto / run 3 -->

**Duration**: 86.2s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 86.25s > 60s

---
Here is the full answer from the CSS expert agent:

---

## Why `height: auto` Transitions Don't Work

CSS can only interpolate between two **numeric values**. Since `auto` is a keyword (not a number), the browser has no way to calculate intermediate steps — so it just snaps instantly. This is a fundamental browser rendering limitation.

---

## Solution 1: `max-height` Workaround (Classic — IE9+)

Transition `max-height` instead of `height`. Set a `max-height` large enough to contain your content:

```css
#child0 {
  max-height: 0;
  overflow: hidden;
  background-color: #dedede;
  transition: max-height 0.4s ease-out;
}

#parent0:hover #child0 {
  max-height: 200px; /* Must be >= actual content height */
}
```

**Trade-off:** The easing will feel slightly off because the browser animates over the full `0 → 200px` range, even if your content is only 80px tall. If `max-height` is too large relative to the content, the animation appears to "pause" at the end. Keep `max-height` close to your real content height. Also note: use `ease-out`, not `ease`, for a more natural feel on close.

---

## Solution 2: CSS Grid Row Transition (Modern — Recommended)

This is the cleanest pure-CSS approach. Wrap the content in a grid container and transition `grid-template-rows` from `0fr` to `1fr`:

```css
.wrapper {
  display: grid;
  grid-template-rows: 0fr;
  transition: grid-template-rows 0.4s ease-out;
}

#parent0:hover .wrapper {
  grid-template-rows: 1fr;
}

.wrapper > #child0 {
  overflow: hidden; /* Required — clips content at 0fr */
  background-color: #dedede;
}
```

```html
<div id="parent0">
  <h1>Hover me</h1>
  <div class="wrapper">
    <div id="child0">
      Some content<br>Some content<br>Some content<br>
    </div>
  </div>
</div>
```

**Why this works:** Unlike `height`, `grid-template-rows: 1fr` resolves to the actual content height at render time, and the browser *can* interpolate between `0fr` and `1fr` smoothly. No guessing required.

**Trade-off:** Requires a wrapper element. Supported in all modern browsers (Chrome 107+, Firefox 107+, Safari 16+).

---

## Solution 3: `interpolate-size` + `calc-size()` (Cutting-Edge — Chrome 129+)

The CSS Working Group added first-class support for animating to intrinsic sizing keywords:

```css
#child0 {
  height: 0;
  overflow: hidden;
  background-color: #dedede;
  interpolate-size: allow-keywords;
  transition: height 0.4s ease-out;
}

#parent0:hover #child0 {
  height: calc-size(auto);
}
```

Use `@supports` to progressively enhance with a `max-height` fallback:

```css
#child0 {
  max-height: 0; /* fallback */
  overflow: hidden;
  transition: max-height 0.4s ease-out;
}

#parent0:hover #child0 {
  max-height: 200px; /* fallback */
}

@supports (height: calc-size(auto)) {
  #child0 {
    height: 0;
    max-height: none;
    interpolate-size: allow-keywords;
    transition: height 0.4s ease-out;
  }
  #parent0:hover #child0 {
    height: calc-size(auto);
  }
}
```

**Trade-off:** Chrome 129+ only (April 2024). Not yet in Firefox or Safari stable. The `@supports` fallback makes this safe to ship today.

---

## Summary

| Approach | Browser Support | Needs Wrapper | Height Guess? |
|---|---|---|---|
| `max-height` | IE9+ / Universal | No | Yes |
| CSS Grid `fr` | Chrome 107+ / Modern | Yes (one div) | No |
| `calc-size(auto)` | Chrome 129+ | No | No |

**Use the Grid solution for new projects today.** Use `max-height` when you need IE or maximum compatibility. Layer in `calc-size()` with `@supports` to future-proof.
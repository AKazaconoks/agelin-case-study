<!-- after / css-expert / so-3508605-transition-height-auto / run 2 -->

**Duration**: 28.8s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the answer from the CSS expert:

---

**The fix — use `max-height` instead of `height`:**

```css
#child0 {
  max-height: 0;
  overflow: hidden;
  background-color: #dedede;
  transition: max-height 1s ease;
}
#parent0:hover #child0 {
  max-height: 500px; /* larger than your content will ever be */
}
```

**Why `height: auto` can't be transitioned:** CSS transitions require the browser to calculate intermediate values between two endpoints. `auto` is not a numeric value — the browser can't interpolate between `0` and "whatever the content needs," so it snaps instantly. `max-height` works because you're transitioning between two concrete pixel values (`0` to `500px`), and the element naturally stops expanding at its actual content height.

**The trade-off to know about:** The transition duration covers the full `max-height` range. If your content is 100px tall but `max-height` is `500px`, the visible slide-down will feel faster than 1 second (it only travels 1/5 of the animated range). Keep `max-height` reasonably close to your expected content size to get a natural feel.

**Modern alternative (cutting-edge):** Browsers are beginning to support `interpolate-size: allow-keywords` and `calc-size()`, which enable true `height: auto` transitions — but cross-browser support is still limited. For production use, `max-height` remains the safe choice.
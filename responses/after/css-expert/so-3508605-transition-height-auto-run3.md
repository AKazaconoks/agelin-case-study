<!-- after / css-expert / so-3508605-transition-height-auto / run 3 -->

**Duration**: 24.8s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here's the css-expert's answer:

---

## The Problem

`height: auto` cannot be transitioned. The browser needs concrete pixel values to calculate intermediate animation frames — it has no idea what value to animate *to*, so it jumps instantly.

---

## Solution 1 — `max-height` transition (recommended)

```css
#child0 {
  max-height: 0;
  overflow: hidden;
  background-color: #dedede;
  transition: max-height 1s ease;
}

#parent0:hover #child0 {
  max-height: 500px; /* generously larger than your content */
}
```

**Why it works:** `max-height` transitions between two known pixel values smoothly. The element's actual height stays `auto` (content-driven), while the *constraint* animates. Set `max-height` on hover to something comfortably larger than your content — you won't get a visual gap because the element only ever grows as tall as its content.

**Caveat:** The easing will feel slightly off if your `max-height` is much larger than the real content height, because the browser spends time "animating" through values the element can't actually reach. Tune `max-height` closer to reality for the best feel.

---

## Solution 2 — Fixed pixel height

```css
#child0 {
  height: 0;
  overflow: hidden;
  background-color: #dedede;
  transition: height 1s ease;
}

#parent0:hover #child0 {
  height: 200px; /* set to your actual content height */
}
```

Precise easing, but you must know the height in advance — brittle if content changes.

---

**Bottom line:** Use the `max-height` approach. It's the standard pure-CSS workaround for the `height: auto` transition limitation.
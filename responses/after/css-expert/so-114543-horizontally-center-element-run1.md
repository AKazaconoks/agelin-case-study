<!-- after / css-expert / so-114543-horizontally-center-element / run 1 -->

**Duration**: 15.7s
**Strict pass**: false
**Timed out**: false
**Failure reason**: assertion failed

---
Here's the answer from the css-expert:

---

**Modern approach — Flexbox (recommended):**

```css
#outer {
  display: flex;
  justify-content: center;
}
```

- `display: flex` turns the parent into a flex container.
- `justify-content: center` centers children along the horizontal (main) axis.
- Works in all evergreen browsers. This is the idiomatic choice for horizontal-only centering.

---

**Also modern — CSS Grid:**

```css
#outer {
  display: grid;
  place-items: center; /* centers both horizontally AND vertically */
}
```

Reach for this when you want both axes centered in one declaration.

---

**Classic fallback (pre-flexbox):**

```css
#outer  { text-align: center; }
#inner  { display: inline-block; }
```

Still works, but flexbox is now the standard. Avoid this in new code.

---

**TL;DR:** Use `display: flex; justify-content: center;` on the outer container — it's the clearest, most semantic modern solution for horizontal centering.
<!-- after / css-expert / so-114543-horizontally-center-element / run 3 -->

**Duration**: 14.5s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
**Modern approach (Flexbox):**
```css
#outer {
  display: flex;
  justify-content: center;
}
```

**Classic fallback (auto margins):**
```css
#inner {
  width: max-content; /* or a fixed width */
  margin: 0 auto;
}
```

**Explanation:** Flexbox with `justify-content: center` is the modern idiomatic approach — it centers any content regardless of width and handles dynamic sizing automatically. The classic `margin: 0 auto` technique still works but requires the inner element to have a defined width (either explicit or `max-content` to shrink-wrap its content). Flexbox is simpler and more flexible for responsive designs, while auto margins remain useful when you're already setting a specific width on the inner element.
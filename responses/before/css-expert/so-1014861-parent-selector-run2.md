<!-- before / css-expert / so-1014861-parent-selector / run 2 -->

**Duration**: 43.5s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here's the comprehensive answer from the CSS expert:

---

## Selecting a Parent Element in CSS

### The Short Answer

For a long time, **CSS had no parent selector** — by design. Your desired syntax (`li < a.active`) was never part of any CSS specification.

**Today, the modern solution is `:has()`:**

```css
li:has(> a.active) {
    property: value;
}
```

---

### Why CSS Historically Couldn't Do This

CSS was built around a single-pass, top-down parsing model. Parent selectors would require the browser to re-evaluate styles after reading children, creating:

- **Performance overhead** — styles couldn't be applied until children were fully parsed
- **Circular dependency risks** — child presence affects parent style, which could affect child style, looping infinitely

---

### The Modern Solution: `:has()` (CSS Selectors Level 4)

```css
/* Direct child a.active inside li */
li:has(> a.active) {
    background-color: #f8f9fa;
    border-left: 4px solid #007cba;
}
```

A practical menu example for your CMS use case:

```css
.menu li:has(> a.active) {
    background-color: #f8f9fa;
    border-left: 4px solid #007cba;
}

.menu a.active {
    color: #007cba;
    font-weight: 600;
}
```

**Browser support:**
| Browser | Supported Since |
|---|---|
| Chrome/Edge | 105+ (Sep 2022) |
| Safari | 15.4+ (Mar 2022) |
| Firefox | 121+ (Dec 2023) |

Use `@supports` for progressive enhancement:

```css
@supports selector(:has(*)) {
    li:has(> a.active) {
        /* modern styles */
    }
}
```

---

### Fallback for Older Browsers

If you need to support legacy browsers, a small JavaScript snippet is the most reliable workaround:

```javascript
document.querySelectorAll('a.active').forEach(link => {
    link.closest('li')?.classList.add('has-active-child');
});
```

```css
li.has-active-child {
    background-color: #f8f9fa;
    border-left: 4px solid #007cba;
}
```

---

**Bottom line:** Pure CSS Level 2 has no solution for this. Use `:has()` for modern browsers (excellent support now), and fall back to a lightweight JS class-toggle for anything older.
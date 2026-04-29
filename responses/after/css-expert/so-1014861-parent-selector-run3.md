<!-- after / css-expert / so-1014861-parent-selector / run 3 -->

**Duration**: 25.0s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the answer from the CSS expert:

---

## CSS Parent/Ancestor Selection: The Reality

**CSS Level 2 Answer**: No, CSS Level 2 does **not** support parent selectors. There is no `<` operator or equivalent — this syntax has never been valid CSS.

---

### Modern CSS Solution (2023+)

```css
li:has(> a.active) {
    property: value;
}
```

- `:has()` is the CSS relational pseudo-class that selects elements containing specific descendants
- `>` ensures a **direct child** relationship (not just any descendant)
- **Browser support**: Chrome 105+, Firefox 121+, Safari 15.4+

---

### Practical Workarounds (for older browsers)

**CSS-only approach** — style the anchor and use padding/margin tricks to simulate a parent highlight:

```css
a.active {
    display: block;
    margin: -10px;
    padding: 10px;
    background: highlight-color;
}
```

**Minimal JavaScript** — add a class to the parent, then style it:

```javascript
document.querySelectorAll('a.active').forEach(a => {
    a.parentElement.classList.add('has-active-child');
});
```

```css
li.has-active-child {
    property: value;
}
```

---

### Why This Was Historically Difficult

CSS was designed as a forward-only cascade system where styles flow from parent to child, matching the document's tree structure and rendering flow. Allowing upward selection would require browsers to re-evaluate parent styles whenever child elements change, creating significant performance overhead and circular dependency risks. The `:has()` pseudo-class finally solved this by implementing efficient invalidation strategies in modern engines — but it took decades to make it feasible.
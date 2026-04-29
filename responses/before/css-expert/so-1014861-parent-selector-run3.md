<!-- before / css-expert / so-1014861-parent-selector / run 3 -->

**Duration**: 41.2s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the css-expert's full answer:

---

## CSS Parent Selectors: Historical Limitations and Modern Solutions

### CSS Level 2: No Native Parent Selection

**No, CSS Level 2 has no native solution.** The hypothetical `<` operator (`li < a.active`) has never existed in any CSS specification. CSS Level 2 only supports selectors that work *downward* in the DOM tree. This limitation existed because parent selectors would require browsers to re-evaluate styles as the DOM changes, which was considered too performance-intensive at the time.

---

### Modern CSS Solution: The `:has()` Pseudo-Class

CSS Selectors Level 4 introduced **`:has()`**, often called the "parent selector," which selects elements based on their descendants.

**For your exact use case:**

```css
/* li that has a direct child a.active */
li:has(> a.active) {
    property: value;
}

/* li that has any descendant a.active */
li:has(a.active) {
    property: value;
}
```

**Browser support** (production-ready):
- Chrome/Edge: v105+ (Aug 2022)
- Firefox: v121+ (Dec 2023)
- Safari: v15.4+ (Mar 2022)

---

### Complete Practical Example

```css
/* Modern browsers */
li:has(> a.active) {
    background-color: #e3f2fd;
    border-left: 4px solid #2196f3;
}

/* Fallback for older browsers */
@supports not selector(:has(*)) {
    a.active {
        display: block;
        background-color: #e3f2fd;
        border-left: 4px solid #2196f3;
        padding: 8px 12px;
        margin: -8px -12px;
    }
}
```

---

### Practical Workarounds (if `:has()` isn't an option)

**1. JavaScript — add a class to the parent `<li>`:**

```javascript
document.querySelectorAll('a.active').forEach(link => {
    link.closest('li').classList.add('has-active-child');
});
```

```css
li.has-active-child { background-color: #e3f2fd; }
```

**2. Make the `<a>` fill the entire `<li>` visually** (so styling the link looks like styling the list item):

```css
li { display: flex; }

li a {
    flex: 1;
    padding: 12px 16px;
}

li a.active {
    background-color: #e3f2fd;
    border-left: 4px solid #2196f3;
    font-weight: bold;
}
```

---

### Recommendation

Use `li:has(> a.active)` for modern browsers with an `@supports`-gated fallback that enhances the `<a>` itself. Since your CMS controls the markup and you can't move the `.active` class to the `<li>`, `:has()` is exactly the native CSS feature designed for this situation.
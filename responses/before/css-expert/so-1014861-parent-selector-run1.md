<!-- before / css-expert / so-1014861-parent-selector / run 1 -->

**Duration**: 40.1s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
## CSS Parent Selectors: No Level 2 Solution, but Modern CSS Has You Covered

### CSS Level 2: No Parent Selector

**CSS Level 2 does not have a parent selector.** The syntax you proposed (`li < a.active`) doesn't exist in any CSS specification. CSS Level 2 only supports descendant selectors from parent to child, not the reverse.

The historical reason: a parent selector would require the browser to parse child elements, then go back and modify parent styles, triggering expensive layout recalculations.

---

### Modern Solution: The `:has()` Pseudo-Class

CSS Selectors Level 4 introduced `:has()`, which provides exactly what you need:

```css
li:has(a.active) {
    property: value;
}
```

For a **direct child** specifically (more precise):

```css
li:has(> a.active) {
    property: value;
}
```

### Complete Example

```html
<ul>
    <li><a href="#" class="active">Active Link</a></li>
    <li><a href="#">Regular Link</a></li>
</ul>
```

```css
/* Targets the <li> that directly contains an <a class="active"> */
li:has(> a.active) {
    background-color: #007acc;
    font-weight: bold;
}
```

---

### Browser Support

`:has()` is now well-supported across all modern browsers:

| Browser | Support Since |
|---|---|
| Chrome/Edge | 105+ (Sep 2022) |
| Safari | 15.4+ (Mar 2022) |
| Firefox | 121+ (Dec 2023) |

---

### Fallback for Older Browsers

If you need to support older Firefox versions, the most practical fallback is JavaScript:

```javascript
document.querySelectorAll('li > a.active').forEach(function(link) {
    link.parentElement.classList.add('has-active-child');
});
```

```css
li.has-active-child {
    property: value;
}
```

You can combine both approaches using feature detection:

```css
@supports selector(:has(*)) {
    li:has(> a.active) {
        background-color: #007acc;
    }
}
```

---

**Bottom line:** There's no pure CSS Level 2 solution. But `:has()` in modern CSS solves this cleanly and works in all current browsers. Given your CMS constraint, `li:has(> a.active)` is exactly the tool you need.
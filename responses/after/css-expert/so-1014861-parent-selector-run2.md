<!-- after / css-expert / so-1014861-parent-selector / run 2 -->

**Duration**: 23.9s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
## Native CSS Parent Selection

CSS **cannot** select a parent element based on its children in CSS Level 2. However, **CSS Level 4 introduces the `:has()` pseudo-class** which provides exactly this functionality with good modern browser support (Chrome 105+, Firefox 121+, Safari 15.4+).

```css
/* Modern solution — selects <li> that directly contains a.active */
li:has(> a.active) {
    property: value;
}
```

## CSS-Only Workarounds

**Approach 1: Style the anchor and make it fill the parent** (most practical for older browsers)
```css
li a.active {
    display: block;
    width: 100%;
    /* Apply styling here instead of on the <li> */
    background-color: #highlight;
    padding: 10px;
    margin: -10px; /* offset any existing li padding */
}
```

**Approach 2: Sibling combinators** (only if the HTML structure allows)
```css
a.active ~ li,
a.active + li {
    property: value;
}
```

## Summary

The `:has()` pseudo-class is the cleanest solution — it acts as a true parent selector by querying whether an element contains specific descendants. For CSS Level 2 / older browser support, the most practical workaround is to **style the `<a>` element directly**, expanding it to fill the `<li>` visually (via `display: block` and matching dimensions). This avoids touching the `<li>` altogether and works everywhere.
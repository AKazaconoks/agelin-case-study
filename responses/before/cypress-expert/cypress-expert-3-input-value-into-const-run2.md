<!-- before / cypress-expert / cypress-expert-3-input-value-into-const / run 2 -->

**Duration**: 22.4s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here's the answer from the Cypress expert:

---

The issue with your code is that you're using `.text()` on an input element, which doesn't work for inputs. Input elements store their value in the `value` property, not as text content.

## Solution 1: Using `.val()` (Recommended)

```js
cy.get('input[name="email"]').then(($input) => {
    const txt = $input.val()
    cy.log(txt)
})
```

## Solution 2: Using `.invoke('val')`

```js
cy.get('input[name="email"]')
  .invoke('val')
  .then((value) => {
    cy.log(value)
  })
```

## Solution 3: Direct one-liner

```js
cy.get('input[name="email"]').invoke('val').then(cy.log)
```

## Key Explanation

| Method | Works on | Returns |
|--------|----------|---------|
| `.text()` | elements with text content (e.g. `<p>`, `<div>`) | inner text |
| `.val()` | form inputs (`<input>`, `<select>`, `<textarea>`) | the `value` property |

`.text()` retrieves the text between HTML tags — but `<input>` elements are self-closing and have no inner text. Their current value lives in the `value` attribute/property, which `.val()` (jQuery) or `.invoke('val')` (Cypress) correctly retrieves.
<!-- after / cypress-expert / cypress-expert-3-input-value-into-const / run 3 -->

**Duration**: 22.4s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here's the answer from the Cypress expert:

---

The issue is that you're using `.text()` instead of `.val()` to get the input field's value.

## Why the original doesn't work

- **`.text()`** gets the text content *between* HTML tags — `<input>` elements are self-closing and have no text content, so it returns an empty string
- **`.val()`** gets the actual value property of the input (what the user typed or was set programmatically)

## Working Solution

```js
cy.get('input[name="email"]').then(($input) => {
  const value = $input.val();
  cy.log(value);
});
```

## Alternative with `.invoke()`

```js
cy.get('input[name="email"]')
  .invoke('val')
  .then((value) => {
    cy.log(value);
  });
```

The `.invoke('val')` form is more idiomatic when you only need the value and don't need the full jQuery element.

## Rule of thumb

| Element type | Method |
|---|---|
| Form inputs (`input`, `textarea`, `select`) | `.val()` |
| Elements with text content (`div`, `span`, `p`) | `.text()` |
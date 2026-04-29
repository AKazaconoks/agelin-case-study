<!-- after / cypress-expert / cypress-expert-3-input-value-into-const / run 2 -->

**Duration**: 18.5s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here's the answer from the cypress-expert:

---

**Why `.text()` doesn't work on input fields**

`.text()` retrieves the text content between HTML tags, but `<input>` elements are self-closing — their content is stored in the `value` property, not as inner text. So `.text()` returns an empty string, and `cy.log()` logs nothing.

**Fix: use `.val()` instead**

```js
cy.get('input[name="email"]').then(($input) => {
    const value = $input.val(); // .val() reads the input's value property
    cy.log(value);
});
```

**Alternative with `.invoke()`**

```js
cy.get('input[name="email"]')
    .invoke('val')
    .then((value) => {
        cy.log(value);
    });
```

**If you need the value later in the test, use an alias**

```js
cy.get('input[name="email"]').invoke('val').as('emailValue');

cy.get('@emailValue').then((value) => {
    cy.log(value);
    // use value in assertions, etc.
});
```

**Summary:** swap `.text()` → `.val()`. The `.val()` method is jQuery's way to read (or set) form element values, and since Cypress wraps jQuery, it works the same way here.
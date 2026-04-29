<!-- after / cypress-expert / cypress-expert-3-input-value-into-const / run 1 -->

**Duration**: 26.4s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the answer from the `cypress-expert` agent:

---

## Root Cause

Your code doesn't work because **`.text()` doesn't read input values** — it reads the text *content* of elements. For `<input>` fields, `.text()` returns an empty string since inputs have no inner text (unlike `<div>Hello</div>`).

---

## Correct Approach

Use **`.val()`** to read input field values:

```js
cy.get('input[name="email"]').then(($input) => {
    const value = $input.val();
    cy.log(value);
});
```

Or the idiomatic Cypress chain using **`.invoke('val')`**:

```js
cy.get('input[name="email"]')
  .invoke('val')
  .then((value) => {
    cy.log(value);
  });
```

---

## Complete Working Example

```js
cy.get('input[name="email"]').type('user@example.com');

// Method 1: jQuery .val() inside .then()
cy.get('input[name="email"]').then(($input) => {
    const emailValue = $input.val();
    cy.log(`Email value: ${emailValue}`);
});

// Method 2: .invoke('val') — cleaner, chainable
cy.get('input[name="email"]')
  .invoke('val')
  .then((value) => {
    cy.log(`Email via invoke: ${value}`);
    expect(value).to.include('@example.com');
  });
```

---

## Key Takeaways

| Method | What it reads |
|---|---|
| `.text()` | Inner text of an element (e.g. `<span>Hello</span>`) |
| `.val()` | Form input's current value (what was typed) |

- **Variable scope is limited to the `.then()` callback.** Cypress commands are asynchronous — you cannot assign a value to an outer `const` and use it outside the callback, as it won't be populated yet.
- `.invoke('val')` is the preferred Cypress-native style for chaining.
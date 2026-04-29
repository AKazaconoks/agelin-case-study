<!-- before / cypress-expert / cypress-expert-3-input-value-into-const / run 1 -->

**Duration**: 28.4s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here's the answer from the Cypress expert:

---

## Why `.text()` Doesn't Work on Input Fields

The `.text()` method retrieves text content **between HTML tags**, but input fields store their values in the `value` **attribute**, not as text content:

```html
<input name="email" value="user@example.com">
<!-- No text content between tags — .text() returns "" -->
```

## Correct Solutions

### 1. Using `.val()` inside `.then()`

```js
cy.get('input[name="email"]').then(($input) => {
    const inputValue = $input.val();
    cy.log(inputValue);
});
```

### 2. Using `.invoke('val')` — more idiomatic Cypress

```js
cy.get('input[name="email"]')
    .invoke('val')
    .then((inputValue) => {
        cy.log(inputValue);
    });
```

### 3. Using Cypress Aliases for reusability across steps

```js
cy.get('input[name="email"]')
    .invoke('val')
    .as('emailValue');

cy.get('@emailValue').then((emailValue) => {
    cy.log(`Email: ${emailValue}`);
});
```

## Complete Working Example

```js
cy.get('input[name="email"]').type('test@example.com');

// Method 1
cy.get('input[name="email"]').then(($input) => {
    const emailValue = $input.val();
    cy.log(`Email: ${emailValue}`);
});

// Method 2 (preferred)
cy.get('input[name="email"]')
    .invoke('val')
    .then((emailValue) => {
        cy.log(`Email: ${emailValue}`);
        expect(emailValue).to.equal('test@example.com');
    });
```

**Key takeaways:**
- Use **`.val()`** (not `.text()`) to read input field values — `.text()` only reads text nodes between tags, which inputs don't have.
- `.invoke('val')` is the preferred Cypress-idiomatic approach as it chains naturally.
- Your `cy.log()` usage inside `.then()` was correct — only the value extraction method was wrong.
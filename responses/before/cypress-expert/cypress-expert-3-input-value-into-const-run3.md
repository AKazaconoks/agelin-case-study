<!-- before / cypress-expert / cypress-expert-3-input-value-into-const / run 3 -->

**Duration**: 23.7s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
The issue in your code is that you're using `.text()` on an input element, which retrieves text *between HTML tags* — not the input's value. Input fields store their data in the `value` property, so `.text()` returns an empty string.

## Fix: Use `.val()` instead

```js
cy.get('input[name="email"]').then(($input) => {
    const txt = $input.val();  // .val() gets the input's value
    cy.log(txt);
});
```

## Alternative: Use `.invoke('val')` for chaining

```js
cy.get('input[name="email"]')
    .invoke('val')
    .then((txt) => {
        cy.log(txt);
    });
```

## Why the difference?

| Method | Use For |
|--------|---------|
| `.text()` | Text content between HTML tags (e.g., `<p>hello</p>`) |
| `.val()` | Value of form inputs (`<input>`, `<textarea>`, `<select>`) |

Input elements like `<input name="email" value="user@example.com">` have no text content — their data lives in the `value` attribute, which `.val()` correctly accesses.
<!-- before / cypress-expert / cypress-expert-1-test-element-does-not-exist / run 1 -->

**Duration**: 24.7s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the answer from the Cypress expert:

---

To test that an element is no longer in the DOM after clicking a checkbox, use `.should('not.exist')`:

```js
// Click the checkbox to hide/remove the element
cy.get('[type="checkbox"]').click();

// Assert the element is no longer in the DOM
cy.get('.check-box-sub-text').should('not.exist');
```

## Complete Toggle Test

```js
it('should toggle element visibility when checkbox is clicked', () => {
  // Initial state - element should be in the DOM
  cy.get('[type="checkbox"]').should('not.be.checked');
  cy.get('.check-box-sub-text').should('exist').and('contain', 'Some text in this div.');

  // Click checkbox - element should be removed from DOM
  cy.get('[type="checkbox"]').click();
  cy.get('.check-box-sub-text').should('not.exist');

  // Click again - element should reappear
  cy.get('[type="checkbox"]').click();
  cy.get('.check-box-sub-text').should('exist').and('contain', 'Some text in this div.');
});
```

## Important Distinction

| Assertion | Meaning |
|---|---|
| `.should('not.exist')` | Element is **completely removed from the DOM** |
| `.should('not.be.visible')` | Element is in the DOM but **hidden via CSS** |

Use `not.exist` when the element is truly removed (e.g., conditionally rendered). Use `not.be.visible` when it's only hidden with CSS (`display: none`, etc.).

## Automatic Retry

No need to add manual waits — Cypress automatically retries the assertion until the timeout is reached, so it handles asynchronous DOM updates gracefully.
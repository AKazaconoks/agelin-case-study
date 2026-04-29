<!-- before / cypress-expert / cypress-expert-1-test-element-does-not-exist / run 3 -->

**Duration**: 29.1s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here's the answer from the Cypress expert:

---

## Asserting an Element is NOT in the DOM

The primary approach is `.should('not.exist')`:

```js
cy.get('[type="checkbox"]').click();
cy.get('.check-box-sub-text').should('not.exist');
```

---

## Key Distinction: Not Existing vs. Not Visible

These are two different assertions:

```js
// Element is completely removed from the DOM
cy.get('.check-box-sub-text').should('not.exist');

// Element exists in DOM but is hidden (display: none, etc.)
cy.get('.check-box-sub-text').should('not.be.visible');
```

Use `not.exist` when the element is truly removed from the DOM (e.g. via `v-if` / `ngIf` / conditional rendering). Use `not.be.visible` when the element is hidden but still in the DOM (e.g. `display: none`).

---

## Full Toggle Example

```js
it('should toggle checkbox and verify element presence', () => {
  // Element present initially
  cy.get('.check-box-sub-text').should('exist');
  cy.get('.check-box-sub-text').contains('Some text in this div.');

  // Click — element should disappear from DOM
  cy.get('[type="checkbox"]').click();
  cy.get('.check-box-sub-text').should('not.exist');

  // Click again — element should reappear
  cy.get('[type="checkbox"]').click();
  cy.get('.check-box-sub-text').contains('Some text in this div.');
});
```

---

## Notes

- **Automatic retry**: Cypress automatically retries `.should('not.exist')` until the element is gone or the timeout expires (default 4s). No manual waiting needed.
- **Increase timeout if needed** (e.g. for slow animations):
  ```js
  cy.get('.check-box-sub-text', { timeout: 10000 }).should('not.exist');
  ```
- You can also assert on text directly:
  ```js
  cy.contains('Some text in this div.').should('not.exist');
  ```
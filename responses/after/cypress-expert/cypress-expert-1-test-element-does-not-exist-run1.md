<!-- after / cypress-expert / cypress-expert-1-test-element-does-not-exist / run 1 -->

**Duration**: 22.5s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here's the answer from the Cypress expert:

---

To assert an element is **not in the DOM**, use `.should('not.exist')`:

```js
// Second click - element should be removed from DOM
cy.get('[type="checkbox"]').click();
cy.get('.check-box-sub-text').should('not.exist');
```

**Complete spec showing both cases:**

```js
describe('checkbox toggle behavior', () => {
  beforeEach(() => {
    cy.visit('/your-page');
  });

  it('shows and hides element when checkbox is toggled', () => {
    // First click - element should appear
    cy.get('[type="checkbox"]').click();
    cy.get('.check-box-sub-text')
      .should('exist')
      .and('contain', 'Some text in this div.');

    // Second click - element should be removed from DOM
    cy.get('[type="checkbox"]').click();
    cy.get('.check-box-sub-text').should('not.exist');
  });
});
```

---

**Key distinction — `not.exist` vs `not.be.visible`:**

| Assertion | Passes when... |
|---|---|
| `.should('not.exist')` | Element is completely removed from the DOM |
| `.should('not.be.visible')` | Element exists but is hidden via CSS (`display: none`, etc.) |

Use `not.exist` when your app **removes** the element from the DOM, and `not.be.visible` when it merely **hides** it.

Cypress also retries the assertion automatically for up to 4 seconds by default, so you don't need any manual waits to handle timing.
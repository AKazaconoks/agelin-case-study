<!-- after / cypress-expert / cypress-expert-1-test-element-does-not-exist / run 3 -->

**Duration**: 25.2s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here's the answer from the Cypress expert:

---

## Asserting an element is NOT in the DOM

Use `.should('not.exist')`:

```js
cy.get('[type="checkbox"]').click();
cy.get('.check-box-sub-text').should('not.exist');
```

### Full spec showing both cases

```js
describe('checkbox toggle behavior', () => {
  beforeEach(() => {
    cy.visit('/checkbox-page'); // adjust to your actual page
  });

  it('shows and hides element when checkbox is toggled', () => {
    // First click — element should appear
    cy.get('[type="checkbox"]').click();
    cy.get('.check-box-sub-text').should('exist').and('contain', 'Some text in this div.');

    // Second click — element should be removed from DOM
    cy.get('[type="checkbox"]').click();
    cy.get('.check-box-sub-text').should('not.exist');
  });
});
```

---

### Why `.should('not.exist')` and not the alternatives?

| Assertion | Use when |
|---|---|
| `.should('not.exist')` | Element is **removed from the DOM entirely** (your case) |
| `.should('not.be.visible')` | Element is in the DOM but **hidden with CSS** (`display: none`, `visibility: hidden`) |
| `.should('have.length', 0)` | Works, but less semantic — reads more like a collection check |

Since your checkbox click is removing the element from the DOM (not just hiding it), `not.exist` is the correct and most readable assertion. Cypress also automatically retries it until the element disappears or the timeout is reached.
<!-- after / cypress-expert / cypress-expert-5-wait-for-page-load / run 2 -->

**Duration**: 28.2s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the cypress-expert's answer:

---

## Waiting for Full-Page Navigation in Cypress

In a multi-page app, the most reliable approaches are:

### Method 1: URL + Element combo (simplest)

```js
cy.get('[data-cy=product-link]').first().click();
cy.url().should('include', '/products/');          // navigation complete
cy.get('[data-cy=product-title]').should('be.visible'); // page rendered
```

`cy.url().should(...)` retries automatically until the URL changes, so you're not guessing at timing. Adding an element assertion ensures the new page has actually rendered, not just that the URL flipped.

### Method 2: `cy.location()` for precise path checks

```js
cy.location('pathname').should('eq', '/products');
```

Prefer this over `cy.url()` when you need an exact path match (no protocol/host noise).

### Method 3: Intercept the HTML document request (most reliable for complex flows)

```js
cy.intercept('GET', '/checkout*').as('checkoutPage');
cy.get('[data-cy=checkout-button]').click();
cy.wait('@checkoutPage');
cy.get('[data-cy=checkout-form]').should('be.visible');
```

This catches the browser fetching the new page's HTML — works even when redirects are multi-step or server-side.

### For form submits that redirect

```js
cy.intercept('POST', '/api/contact').as('submitContact');
cy.intercept('GET', '/thank-you*').as('thankYouPage');

cy.get('[data-cy=submit]').click();
cy.wait('@submitContact');   // POST lands
cy.wait('@thankYouPage');    // redirect resolves
cy.get('[data-cy=success-message]').should('contain', 'Thank you');
```

---

**Summary:** Never use `cy.wait(ms)` for navigation — all three methods above are deterministic. Start with the URL + element combo; escalate to `cy.intercept` on the HTML request for server-side redirects or multi-step flows.
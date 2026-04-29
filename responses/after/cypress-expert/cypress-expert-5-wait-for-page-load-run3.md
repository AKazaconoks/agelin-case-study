<!-- after / cypress-expert / cypress-expert-5-wait-for-page-load / run 3 -->

**Duration**: 33.3s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here's the expert answer from the Cypress agent:

---

## Waiting for Full-Page Navigation in Cypress

The idiomatic approach is `cy.url().should(...)` — it retries automatically until the URL matches, confirming the browser has navigated and the new page is loaded.

```ts
// cypress/e2e/navigation.cy.ts
describe('multi-page navigation', () => {
  it('waits for full-page navigation to complete', () => {
    cy.visit('/dashboard');

    cy.get('[data-cy=settings-link]').click();

    // Retries until URL confirms we're on the new page
    cy.url().should('include', '/settings');

    // Now safe to assert on new page content
    cy.get('[data-cy=settings-header]').should('be.visible');
  });

  it('handles form submissions that redirect', () => {
    cy.visit('/contact');

    cy.get('[data-cy=name]').type('John Doe');
    cy.get('[data-cy=submit]').click();

    cy.url().should('include', '/thank-you');
    cy.contains('Thank you for your message').should('be.visible');
  });

  it('uses regex for dynamic segments', () => {
    cy.visit('/products');
    cy.get('[data-cy=product-123]').click();

    cy.url().should('match', /\/products\/\d+$/);
  });
});
```

**Why it works:** `cy.url().should()` automatically retries until the assertion passes, handling the async nature of navigation — confirming both that navigation occurred *and* that the new page is loaded enough to read the URL.

**Key gotchas:**
- Never use `cy.wait(ms)` for navigation timing — the URL change is the reliable signal
- Prefer `cy.url()` over `cy.location('pathname')` unless you specifically need to exclude the domain
- If there's a server-side redirect chain, `cy.url()` waits for the **final** destination
- For extra confidence, chain a DOM assertion after the URL check to confirm the new page rendered
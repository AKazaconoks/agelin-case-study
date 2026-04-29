<!-- before / cypress-expert / cypress-expert-5-wait-for-page-load / run 2 -->

**Duration**: 36.1s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here's the answer from the Cypress expert:

---

In Cypress, waiting for full page navigation in a traditional multi-page application requires different strategies than waiting for XHR requests. Here are the recommended approaches:

## 1. `cy.url()` with Assertions

The most reliable method is asserting the URL changed to your expected destination:

```javascript
cy.get('[data-cy="submit-button"]').click()
cy.url().should('include', '/dashboard')

// Or exact match
cy.url().should('eq', 'https://example.com/new-page')
```

Cypress's retry-ability handles the waiting automatically — it will keep retrying the assertion until it passes or times out.

## 2. Combine URL Change with Page Content

For more robustness, pair the URL assertion with a page-specific element:

```javascript
cy.get('[data-cy="login-button"]').click()
cy.url().should('include', '/dashboard')
cy.get('[data-cy="dashboard-header"]').should('be.visible')
```

## 3. `cy.location()` for Granular URL Control

```javascript
cy.get('[data-cy="search-button"]').click()
cy.location().should((loc) => {
  expect(loc.pathname).to.eq('/search')
  expect(loc.search).to.include('query=test')
})
```

## 4. Handling Redirects

```javascript
cy.get('[data-cy="checkout-button"]').click()
cy.url().should('not.include', '/cart')   // left old page
cy.url().should('include', '/payment')    // arrived at new page
cy.get('[data-cy="payment-form"]').should('be.visible')
```

## 5. Custom Timeout for Slow Pages

```javascript
cy.url({ timeout: 10000 }).should('include', '/slow-page')
```

## Key Takeaway

The core pattern is simple: **assert the URL changed, then assert that page-specific content is visible.** Cypress retries these assertions automatically, so no explicit `cy.wait()` with a hard-coded delay is needed. The URL assertion ensures you've left the old page; the content assertion ensures the new page is fully rendered and ready.
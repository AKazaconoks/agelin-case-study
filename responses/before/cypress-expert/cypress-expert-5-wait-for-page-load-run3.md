<!-- before / cypress-expert / cypress-expert-5-wait-for-page-load / run 3 -->

**Duration**: 43.9s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here's the answer from the Cypress expert:

---

## Waiting for Full Page Navigation in Cypress (Non-SPA)

### The Core Approaches

**1. Assert on `cy.url()` or `cy.location()`**

The simplest and most idiomatic way — Cypress will retry until the URL matches:

```javascript
cy.get('a[href="/new-page"]').click()

cy.url().should('include', '/new-page')
// or for pathname only:
cy.location('pathname').should('eq', '/new-page')
```

**2. Wait for a page-specific element**

Wait for something that only exists on the destination page:

```javascript
cy.get('a').contains('Products').click()
cy.get('[data-testid="product-list"]').should('be.visible')
```

Cypress's built-in retry-ability handles the timing — it will keep checking until the element appears or the timeout expires.

**3. Intercept the document request with `cy.intercept()`**

If you want an alias-style wait (similar to XHR), intercept the HTML document itself:

```javascript
cy.intercept('GET', '/new-page').as('pageLoad')
cy.get('a[href="/new-page"]').click()
cy.wait('@pageLoad')
```

**4. Wait for `document.readyState`**

For pages with heavy scripts, combine URL checks with a readyState assertion:

```javascript
cy.get('form').submit()
cy.url().should('include', '/success')
cy.document().should('have.property', 'readyState', 'complete')
```

**5. Form submit → redirect pattern**

```javascript
cy.intercept('POST', '/api/login').as('loginRequest')
cy.get('form').submit()
cy.wait('@loginRequest')
cy.url().should('include', '/dashboard')
cy.get('[data-testid="welcome-message"]').should('be.visible')
```

---

### Key Takeaway

Unlike SPAs where you intercept XHR, for multi-page apps the recommended pattern is:

1. **Trigger** the navigation (click, submit, etc.)
2. **Assert the URL** changed to what you expect
3. **Assert a page-specific element** is visible

Cypress's automatic retry + built-in `defaultCommandTimeout` handles the waiting — you rarely need an explicit `cy.wait(ms)`.
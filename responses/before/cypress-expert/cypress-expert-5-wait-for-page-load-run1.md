<!-- before / cypress-expert / cypress-expert-5-wait-for-page-load / run 1 -->

**Duration**: 32.9s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here's the answer from the Cypress expert:

---

## Waiting for Full-Page Navigation in Cypress

For multi-page apps, the recommended approaches are:

### 1. Wait for URL change (most common)

```javascript
cy.get('[data-testid="navigate-button"]').click()
cy.url().should('include', '/new-page')
```

### 2. Wait for a page-specific element

```javascript
cy.get('a[href="/dashboard"]').click()
cy.get('[data-testid="dashboard-header"]').should('be.visible')
```

### 3. Combine both for maximum reliability

```javascript
cy.get('[data-testid="submit-form"]').click()
cy.url().should('include', '/success')
cy.get('[data-testid="success-message"]').should('be.visible')
```

### 4. Document ready state (belt-and-suspenders)

```javascript
cy.get('[data-testid="navigate"]').click()
cy.window().its('document.readyState').should('eq', 'complete')
cy.url().should('include', '/new-page')
```

### Key point

Cypress commands like `cy.url().should(...)` and `cy.get(...).should('be.visible')` **automatically retry** until the assertion passes or the timeout is exceeded. This means they naturally handle the wait for navigation to complete — no need for `cy.wait(3000)` or similar arbitrary sleeps.

**Avoid** using fixed `cy.wait(ms)` for navigation — it's both unreliable and slow. Always assert on something observable (URL or a unique element on the destination page).
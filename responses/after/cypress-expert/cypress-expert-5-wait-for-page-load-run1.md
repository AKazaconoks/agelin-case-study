<!-- after / cypress-expert / cypress-expert-5-wait-for-page-load / run 1 -->

**Duration**: 34.8s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the cypress-expert's answer:

---

## Waiting for Full Page Navigation in Cypress (Multi-Page Apps)

The idiomatic approach is `cy.url()` or `cy.location()` with `.should()` assertions. These commands **automatically retry** until the condition is met, so they handle async page loads without fragile `cy.wait(number)` calls.

### Basic Pattern

```js
cy.get('[data-cy=submit-button]').click();

// Retries until URL includes the new path
cy.url().should('include', '/dashboard');

// Or for an exact match
cy.url().should('eq', 'https://example.com/success');

// Target just the pathname (cleaner for multi-env setups)
cy.location('pathname').should('eq', '/user/profile');
```

### Full Login → Dashboard Example

```js
it('navigates from login to dashboard', () => {
  cy.visit('/login');

  cy.get('[data-cy=username]').type('testuser');
  cy.get('[data-cy=password]').type('password123');
  cy.get('[data-cy=login-button]').click();

  cy.url().should('include', '/dashboard');          // navigation done
  cy.get('[data-cy=welcome-message]').should('be.visible'); // page fully loaded
});
```

### Redirect Chains

```js
cy.get('[data-cy=submit]').click();
cy.url().should('not.include', '/login');   // confirmed we left
cy.url().should('include', '/dashboard');   // confirmed we arrived
```

### Slow Redirects

```js
cy.get('[data-cy=submit]').click();
cy.url().should('not.include', '/form',   { timeout: 10000 });
cy.url().should('include',    '/result',  { timeout: 10000 });
```

---

### Gotchas for Multi-Page (Non-SPA) Apps

| Pitfall | Fix |
|---|---|
| Using `cy.wait(2000)` for timing | Replace with `cy.url().should(...)` — it retries automatically |
| Asserting only on the URL | Also assert on a page element (`cy.get(...).should('be.visible')`) so you know the new page's HTML has rendered |
| Redirect chains confusing assertions | Use a `not.include` assertion first to confirm departure, then an `include` assertion for the destination |

The core insight: **`cy.url()` and `cy.location()` are retry-able queries**, not one-shot checks — that's what makes them the right tool for navigation timing instead of arbitrary sleeps.
<!-- before / cypress-expert / cypress-expert-4-handle-async-code / run 2 -->

**Duration**: 56.7s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the cypress-expert's full answer:

---

## Why This Conflict Exists

Cypress has its own **command queue system** fundamentally different from native JavaScript Promises:

1. **Cypress Commands** — `cy.*` calls are enqueued and executed asynchronously in order. They return "Chainables", not real Promises.
2. **Native Promises** — `async/await` executes immediately when called.
3. **The Conflict** — Mixing them creates ambiguity about execution order. Cypress detects a native Promise being returned from a hook *while* Cypress commands are also queued, and it errors to prevent race conditions.

---

## Solution Patterns

### Pattern 1: `cy.then()` to Bridge Async — Recommended

```js
before(() => {
  cy.then(async () => {
    await user.createOnServer()
    offer = await user.createOffer()
    await offer.publish()
  }).then(() => {
    user.login()
    cy.visit(`/offers/${offer.details.id}`)
    cy.get('.offer-description__content button').as('showMoreButton')
  })
})
```

`cy.then()` accepts a callback that can return a native Promise. Cypress waits for it to resolve before continuing the command queue — this is the escape hatch you need.

---

### Pattern 2: Custom Commands (Best for 2000+ Tests)

For scale, extract this into a reusable custom command:

```js
// cypress/support/commands.js
Cypress.Commands.add('setupUserWithOffer', (userData) => {
  cy.then(async () => {
    const user = new User(userData)
    await user.createOnServer()
    const offer = await user.createOffer()
    await offer.publish()
    return { user, offer }
  }).then(({ user, offer }) => {
    user.login()
    cy.visit(`/offers/${offer.details.id}`)
    cy.get('.offer-description__content button').as('showMoreButton')
    cy.wrap(user).as('currentUser')
    cy.wrap(offer).as('currentOffer')
  })
})

// In your test
before(() => {
  cy.setupUserWithOffer({ first_name: ..., email: ..., password: 'xxx' })
})

it('XXX', function () {
  // this.currentUser, this.currentOffer available here
})
```

---

### Pattern 3: Keep `before` / `beforeEach` Separate (Your Current Working Code)

This is actually fine and idiomatic — keep the async REST setup in `before` and Cypress navigation in `beforeEach`. The separation is clean and predictable.

---

## Key Caveats at Scale

| Concern | Guidance |
|---|---|
| **Variable scope** | Values assigned inside `cy.then()` callbacks may not be visible outside — use `cy.wrap().as()` to expose them |
| **Error handling** | Wrap `await` calls in try/catch and rethrow with context so failures are readable |
| **Test isolation** | Use unique emails per run (e.g. `QA_${Date.now()}@...`) to avoid collisions in parallel execution |
| **Performance** | Consider DB seeding via `cy.task()` for the heaviest setups — faster than HTTP round-trips for 2000 tests |

The short rule: **never use `async` on a Cypress hook directly**. Instead, use `cy.then(async () => { ... })` as a bridge — it hands control back to Cypress's queue while still letting you `await` your API calls inside.
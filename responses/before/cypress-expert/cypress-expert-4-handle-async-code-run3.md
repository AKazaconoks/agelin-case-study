<!-- before / cypress-expert / cypress-expert-4-handle-async-code / run 3 -->

**Duration**: 49.9s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here's the cypress-expert agent's answer:

---

## Why Cypress Throws This Error

Cypress uses a **command queue architecture** where all `cy.*` commands are queued and executed sequentially, not immediately. When you use `async/await`, JavaScript waits for a Promise to resolve right away — but `cy.*` commands return chainables that are added to the queue for later execution.

The conflict: Cypress detects that your `async` function returned a Promise while also enqueuing `cy.*` commands inside it, which creates race conditions and unpredictable behavior.

---

## The Fix: Use `cy.then()` to Bridge the Two Worlds

`cy.then()` accepts a callback that can return a Promise. Cypress will pause its queue and wait for that Promise to settle before continuing. This is the correct bridge.

### Your rewritten `before` block

```js
before(() => {
  cy.then(async () => {
    // Async API calls — Cypress waits for these to finish
    await user.createOnServer()
    offer = await user.createOffer()
    await offer.publish()
  })
  .then(() => {
    // Cypress commands — enqueued after the Promise resolves
    user.login()
    cy.visit(`/offers/${offer.details.id}`)
    cy.get('.offer-description__content button').as('showMoreButton')
  })
})
```

The `before` itself is **not** `async`. The async work lives inside `cy.then()`, and the Cypress commands follow in a chained `.then()`.

---

## Alternative: `cy.wrap(promise)` pattern

```js
before(() => {
  cy.wrap(
    user.createOnServer()
      .then(() => user.createOffer())
      .then(o => { offer = o; return offer.publish(); })
  ).then(() => {
    user.login()
    cy.visit(`/offers/${offer.details.id}`)
    cy.get('.offer-description__content button').as('showMoreButton')
  })
})
```

`cy.wrap()` wraps any thenable and slots it into the command queue.

---

## Recommended: Extract to a Custom Command

For 2000 tests, a custom command pays for itself immediately:

```js
// cypress/support/commands.js
Cypress.Commands.add('setupUserWithOffer', (userInstance) => {
  cy.then(async () => {
    await userInstance.createOnServer()
    const offer = await userInstance.createOffer()
    await offer.publish()
    return offer
  }).then((offer) => {
    userInstance.login()
    cy.visit(`/offers/${offer.details.id}`)
    cy.wrap(offer).as('offer')
    cy.get('.offer-description__content button').as('showMoreButton')
  })
})

// In your test
before(() => {
  cy.setupUserWithOffer(user).then(() => {
    cy.get('@offer').then(o => { offer = o })
  })
})
```

---

## Key Caveats

| Rule | Why |
|---|---|
| Never mark the `before`/`beforeEach` callback itself as `async` | Returning a native Promise confuses Cypress's queue |
| Keep `cy.*` calls outside the `async` callback | Commands enqueued inside an unresolved Promise fire at the wrong time |
| Use `cy.session()` for login if you have many tests | Avoids repeating full login flows; restores cookie/localStorage state instead |
| Use `cy.wrap(value).as('alias')` to share data between hooks and tests | Avoids closure-variable bugs under Cypress's async execution |

---

**Bottom line:** The rule of thumb is — `cy.then(async () => { /* await stuff */ })` for all your async API setup, then a chained `.then(() => { /* cy.* commands */ })` for your Cypress interactions. Keep the two paradigms in separate callbacks and Cypress stays happy.
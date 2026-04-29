<!-- after / cypress-expert / cypress-expert-4-handle-async-code / run 2 -->

**Duration**: 53.4s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the cypress-expert's answer to your question:

---

## Why Cypress Prohibits Mixing `async/await` with `cy.*` Commands

Cypress maintains a **command queue** that executes sequentially. `async/await` creates native JS Promises that run *outside* this queue. When you mix them, Cypress can't guarantee execution order — your awaited Promise might depend on Cypress state that hasn't materialized yet. Hence the error.

---

## Solution 1: `cy.wrap().then()` — Quickest Fix

Keep `before` synchronous; wrap the async block so it joins the queue, then chain Cypress commands in a subsequent `.then()`:

```js
before(() => {
  cy.wrap(null)
    .then(async () => {
      await user.createOnServer()
      offer = await user.createOffer()
      await offer.publish()
    })
    .then(() => {
      user.login()
      cy.visit(`/offers/${offer.details.id}`)
      cy.get('.offer-description__content button').as('showMoreButton')
    })
})
```

**Key rule:** never put `cy.*` calls inside the same `async` callback — keep them in a separate `.then()` that Cypress chains *after* the Promise resolves.

---

## Solution 2: Chain Everything with `cy.then()`

More idiomatic if you're going full Cypress-style:

```js
before(() => {
  cy.wrap(user.createOnServer())
    .then(() => cy.wrap(user.createOffer()))
    .then((createdOffer) => {
      offer = createdOffer
      return cy.wrap(offer.publish())
    })
    .then(() => {
      user.login()
      cy.visit(`/offers/${offer.details.id}`)
      cy.get('.offer-description__content button').as('showMoreButton')
    })
})
```

---

## Solution 3: Replace API Calls with `cy.request()` (Best Long-term)

If your `User` class methods are HTTP calls, wrapping them as custom Cypress commands lets everything live natively in the queue:

```js
// cypress/support/commands.js
Cypress.Commands.add('createUser', (userData) => {
  cy.request('POST', '/api/users', userData).its('body')
})

Cypress.Commands.add('createOffer', (userId) => {
  cy.request('POST', `/api/users/${userId}/offers`, {}).its('body')
})

Cypress.Commands.add('publishOffer', (offerId) => {
  cy.request('PUT', `/api/offers/${offerId}/publish`)
})

// spec file
before(() => {
  cy.createUser({ first_name: ..., email: ..., password: ... })
    .then((userData) => {
      user.setData(userData)
      return cy.createOffer(userData.id)
    })
    .then((offerData) => {
      offer = offerData
      return cy.publishOffer(offer.id)
    })
    .then(() => {
      user.login()
      cy.visit(`/offers/${offer.id}`)
      cy.get('.offer-description__content button').as('showMoreButton')
    })
})
```

---

## Solution 4: `cy.task()` for Complex Node-side Setup

Move all async setup logic to a Cypress task (runs in Node, outside the browser):

```js
// cypress.config.js
setupNodeEvents(on) {
  on('task', {
    async setupTestData(userData) {
      const user = new User(userData)
      await user.createOnServer()
      const offer = await user.createOffer()
      await offer.publish()
      return { user: user.details, offer: offer.details }
    }
  })
}

// spec file
before(() => {
  cy.task('setupTestData', { first_name: ..., email: ..., password: ... })
    .then(({ user: userData, offer: offerData }) => {
      user.setData(userData)
      offer = offerData
      user.login()
      cy.visit(`/offers/${offer.id}`)
      cy.get('.offer-description__content button').as('showMoreButton')
    })
})
```

---

## Summary

| Approach | Effort | Best for |
|---|---|---|
| `cy.wrap().then()` | Minimal | Quick fix keeping existing `User` class |
| `cy.then()` chaining | Low | Idiomatic Cypress style |
| `cy.request()` custom commands | Medium | Long-term maintainability across 2000 tests |
| `cy.task()` | Medium | Heavy server-side setup logic |

**The cardinal rule:** never mix `async/await` and `cy.*` in the same function scope. Always bridge them with `cy.wrap()` or a task, keeping Cypress commands in a separate `.then()` callback.
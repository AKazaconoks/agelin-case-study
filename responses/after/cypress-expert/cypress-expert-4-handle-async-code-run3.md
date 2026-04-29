<!-- after / cypress-expert / cypress-expert-4-handle-async-code / run 3 -->

**Duration**: 46.5s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here's the cypress-expert's answer:

---

## Why This Error Happens

Cypress maintains a **command queue** that executes asynchronously in a controlled, sequential manner. When you use `async/await` in a hook, you're telling Cypress the hook returns a Promise. But then inside that Promise, you're also queueing Cypress commands (`cy.visit`, `cy.get`), which creates a race condition — Cypress can't guarantee async operations complete before the queued commands run, so it throws the error to prevent unpredictable behavior.

---

## The Correct Pattern: `cy.wrap().then(async () => ...)`

Bridge your async API calls into Cypress's queue using `cy.wrap(null).then(async () => { ... })`:

```js
before(() => {
  cy.wrap(null).then(async () => {
    await user.createOnServer()
    offer = await user.createOffer()
    await offer.publish()
  }).then(() => {
    // Back in Cypress-land — queue commands normally
    user.login()
    cy.visit(`/offers/${offer.details.id}`)
    cy.get('.offer-description__content button').as('showMoreButton')
  })
})
```

The key insight: return a `cy.wrap` chain (not a native Promise) from the hook, and keep async API calls inside the first `.then()` and Cypress commands in the subsequent `.then()`.

---

## Alternative Approaches for a 2000-Test Migration

### 1. Keep the Working Separation (Simplest)

Your original `before` + `beforeEach` split actually works well and is idiomatic. If it's not broken, don't fix it:

```js
before(async () => {
  // Pure async — no cy.* commands
  await user.createOnServer()
  offer = await user.createOffer()
  await offer.publish()
})

beforeEach(() => {
  // Pure Cypress commands — references the var set above
  user.login()
  cy.visit(`/offers/${offer.details.id}`)
  cy.get('.offer-description__content button').as('showMoreButton')
})
```

### 2. Custom Command to Reduce Repetition

Wrap the setup into a reusable command — valuable when the same pattern appears across hundreds of tests:

```js
// cypress/support/commands.js
Cypress.Commands.add('setupUserAndOffer', (userData) => {
  cy.wrap(null).then(async () => {
    const user = new User(userData)
    await user.createOnServer()
    const offer = await user.createOffer()
    await offer.publish()
    return { user, offer }
  })
})
```

### 3. `cy.task()` for Heavy API Operations

Move async Node.js work into the plugin layer — keeps tests clean and avoids the async/Cypress boundary entirely:

```js
// cypress.config.js
on('task', {
  async createUserWithOffer(userData) {
    const user = new User(userData)
    await user.createOnServer()
    const offer = await user.createOffer()
    await offer.publish()
    return { userId: user.id, offerId: offer.details.id, authToken: user.authToken }
  }
})

// In your test:
before(() => {
  cy.task('createUserWithOffer', userData).then((result) => {
    cy.visit(`/offers/${result.offerId}`)
    cy.get('.offer-description__content button').as('showMoreButton')
  })
})
```

---

## Rules of Thumb for the Migration

| Do | Don't |
|---|---|
| Use `cy.wrap(null).then(async () => ...)` to bridge | Mix `async/await` directly with `cy.*` in the same function |
| Keep async API calls and Cypress commands in separate `.then()` blocks | Return a native Promise from a hook that also queues cy commands |
| Use `cy.task()` for heavy setup that doesn't touch the DOM | Use `async/await` at the hook level when you need Cypress commands |
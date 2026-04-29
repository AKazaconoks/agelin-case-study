<!-- before / cypress-expert / cypress-expert-4-handle-async-code / run 1 -->

**Duration**: 53.4s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here's the cypress-expert's answer to your question:

---

## Why Cypress Forbids Mixing async/await with cy Commands

Cypress has its own **command queue** system that manages async operations differently from native Promises:

- **Cypress commands** (`cy.visit()`, `cy.get()`, etc.) are queued and executed sequentially
- **async/await** creates native JS Promises that execute immediately
- Mixing them creates a race condition Cypress can't resolve — hence the error

---

## The Solutions

### Option 1: Use `cy.wrap()` + `.then()` (Recommended)

```js
before(() => {
  cy.wrap(user.createOnServer())
    .then(() => user.createOffer())
    .then((createdOffer) => {
      offer = createdOffer
      return offer.publish()
    })
    .then(() => {
      user.login()
      cy.visit(`/offers/${offer.details.id}`)
      cy.get('.offer-description__content button').as('showMoreButton')
    })
})
```

`cy.wrap()` bridges a native Promise into Cypress's command queue, so everything stays in order.

### Option 2: Keep API Setup and UI Setup Separate (Simplest)

Your **original working code** was actually the right pattern — just keep it that way:

```js
before(async () => {
  // Pure API setup — no cy commands
  await user.createOnServer()
  offer = await user.createOffer()
  await offer.publish()
})

beforeEach(() => {
  // Pure Cypress commands — no async/await
  user.login()
  cy.visit(`/offers/${offer.details.id}`)
  cy.get('.offer-description__content button').as('showMoreButton')
})
```

This separation of concerns is idiomatic Cypress and avoids the problem entirely.

### Option 3: Custom Command (Best for 2000+ Tests)

In `cypress/support/commands.js`:

```js
Cypress.Commands.add('setupOfferTest', (user) => {
  cy.wrap(user.createOnServer())
    .then(() => user.createOffer())
    .then((offer) => {
      cy.wrap(offer.publish()).then(() => {
        user.login()
        cy.visit(`/offers/${offer.details.id}`)
        cy.get('.offer-description__content button').as('showMoreButton')
        return cy.wrap(offer)
      })
    })
})
```

Then in tests:

```js
before(() => {
  cy.setupOfferTest(user).then((createdOffer) => {
    offer = createdOffer
  })
})
```

---

## Key Takeaways

1. **Never mix** `async/await` directly with `cy` commands in the same function
2. **Use `cy.wrap(promise)`** to hand a native Promise to Cypress's queue
3. **Separate API setup (`before` with `async`) from UI setup (`beforeEach` with cy commands)** — this is idiomatic and clean
4. For reuse across 2000 tests, extract setup into **custom Cypress commands**
5. Consider **`cy.session()`** (Cypress 8.2+) to cache login state and avoid re-authenticating on every test
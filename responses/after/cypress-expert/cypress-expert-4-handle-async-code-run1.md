<!-- after / cypress-expert / cypress-expert-4-handle-async-code / run 1 -->

**Duration**: 37.4s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the cypress-expert agent's answer:

---

## Why Cypress Rejects `async/await` in Hooks

Cypress has its own command queue system — `cy.*` calls don't execute immediately, they enqueue work. When you mark a hook `async`, Cypress sees a native Promise being returned, which short-circuits its queue. The two systems fight each other, hence the error.

**The rule:** never put `async` directly on a Cypress hook. Instead, bridge your async API calls into Cypress's queue using `cy.wrap()`.

---

## The Fix — Merged `before()` Hook

```js
before(() => {
  cy.wrap(null).then(async () => {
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

- `cy.wrap(null).then(async () => {...})` runs your API calls inside Cypress's queue, so `async/await` is safe there
- The second `.then()` only fires after the async block resolves — `offer` is guaranteed to be set
- No `async` on the hook itself

---

## Alternative — Explicit `cy.wrap(promise)` Chaining

```js
before(() => {
  cy.wrap(user.createOnServer())
    .then(() => cy.wrap(user.createOffer()))
    .then((createdOffer) => {
      offer = createdOffer
      return cy.wrap(offer.publish())
    })
})

beforeEach(() => {
  user.login()
  cy.visit(`/offers/${offer.details.id}`)
  cy.get('.offer-description__content button').as('showMoreButton')
})
```

---

## When to Use Each

| Pattern | Best for |
|---|---|
| Merged `before` | One-time expensive setup (your 1.5 min offer creation) |
| Separate `before` + `beforeEach` | When each test needs fresh navigation state / better isolation |

For your use case — creating offers via REST API once and reusing them — the merged approach is the right call. Keep `beforeEach` separate only if you need each test to land on a fresh page load.
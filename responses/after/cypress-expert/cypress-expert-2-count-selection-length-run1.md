<!-- after / cypress-expert / cypress-expert-2-count-selection-length / run 1 -->

**Duration**: 41.0s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here's the full answer from the Cypress expert:

---

## The Correct Idiomatic Way

The standard Cypress way to assert on element count is:

```js
cy.get('.datatable tr').should('have.length', 4)
```

This is clean, reads naturally, and leverages Cypress's built-in retry logic.

---

## Why Your Attempts Didn't Work

### 1. `expect(cy.get(...))` doesn't work

```js
expect(cy.get('.datatable').find('tr')).to.have.lengthOf(4)  // ❌
```

`cy.get()` returns a **Chainer** — a thenable proxy object that represents a future command in Cypress's command queue. It's not the actual DOM elements. You can't use Chai's `expect()` directly on Chainers because they don't have a `length` property yet.

### 2. `Cypress.$` selector issue

```js
expect(Cypress.$('.datatable > tr')).to.have.lengthOf(4)  // ❌ (returns 0)
```

Two problems here:
- `Cypress.$` runs **synchronously** against the current DOM state — no retries
- The `>` child combinator is too restrictive — table rows live inside `<tbody>`, so they're **not direct children** of `.datatable`. Use `cy.get('.datatable tr')` (descendant selector) instead.

---

## Alternative Approaches

### Using `.its('length')`

```js
cy.get('.datatable tr').its('length').should('eq', 4)
```

Useful when you need the count for further operations:

```js
cy.get('.datatable tr').its('length').then(rowCount => {
  cy.log(`Found ${rowCount} rows`)
})
```

### Chaining multiple assertions

```js
cy.get('.datatable tr')
  .should('have.length', 4)
  .and('be.visible')
```

---

## Why Your `.each()` Approach Works But Isn't Ideal

```js
cy.get('.datatable').find('tr').each(function(row, i){
    expect(i).to.be.lessThan(4)
})
```

This works because `.each()` gives you the actual DOM elements in its callback, where `expect()` on a plain number is valid. But it's overkill — it iterates every element, is less readable, and the assertion logic is backwards (checking `index < 4` rather than `total count === 4`).

---

## Key Takeaways

1. **Use `.should('have.length', N)`** for element counting — idiomatic and resilient
2. **Cypress commands are async** — they return Chainers, not immediate values, so `expect()` on them won't work outside a `.then()` callback
3. **Avoid `Cypress.$`** for assertions — no retry logic
4. **Use descendant selectors** (`table tr`) not child selectors (`table > tr`) — tables always have a `<tbody>` in between
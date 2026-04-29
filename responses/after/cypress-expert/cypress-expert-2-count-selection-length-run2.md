<!-- after / cypress-expert / cypress-expert-2-count-selection-length / run 2 -->

**Duration**: 34.2s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here's the answer from the Cypress expert:

---

The idiomatic Cypress way to assert on collection length is `.should('have.length', N)`:

```js
cy.get('.datatable tr').should('have.length', 4)
```

## Why your attempts didn't work

**`expect(cy.get(...))` — asserting on the wrong thing**

`cy.get()` returns a Cypress **Chainable** (a command object queued for async execution), not the DOM elements themselves. You're asserting on the wrapper, not the found elements.

**`.should()` integrates with Cypress's retry loop**

```js
cy.get('.datatable tr').should('have.length', 4)
```

`.should()` re-runs the assertion on every retry until it passes or times out — essential for dynamically-loaded tables.

**`Cypress.$('.datatable > tr')` returned 0 — wrong CSS selector**

The `>` child combinator requires `<tr>` to be a *direct* child of `.datatable`, but real HTML tables always have a `<tbody>` in between:

```html
<table class="datatable">
  <tbody>          <!-- tr is a child of tbody, not table -->
    <tr>...</tr>
  </tbody>
</table>
```

Also, `Cypress.$()` is synchronous — it won't wait for dynamic content. Use `cy.get()` instead.

## Other useful length assertions

```js
cy.get('.datatable tr').should('have.length', 4)          // exact
cy.get('.datatable tr').should('have.length.at.least', 1) // minimum
cy.get('.datatable tr').should('have.length.greaterThan', 0)
cy.get('.datatable tr').should('have.length.lessThan', 10)
```

## When you need the count as a value

If you need the number for branching logic, use `.then()`:

```js
cy.get('.datatable tr').then($rows => {
  const count = $rows.length
  cy.log(`Found ${count} rows`)
})
```

Key rule: `.should()` for assertions (retries automatically), `.then()` for imperative logic that needs the actual elements.
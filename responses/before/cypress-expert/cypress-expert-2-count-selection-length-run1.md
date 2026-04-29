<!-- before / cypress-expert / cypress-expert-2-count-selection-length / run 1 -->

**Duration**: 41.6s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here's the answer from the Cypress expert:

---

## Why Your Attempts Didn't Work

### 1. `.each()` with index checking
Your working approach is inefficient — it iterates every element just to count.

### 2. `cy.log(cy.get(...))`
Shows `[object Object]` because `cy.get()` returns a **Cypress chainable**, not DOM elements. Cypress commands are asynchronous.

### 3. `expect(cy.get(...)).to.have.lengthOf(4)`
Fails because you're asserting on the chainable object itself, not the DOM elements it will eventually yield.

### 4. `Cypress.$('.datatable > tr')` returns 0
The `>` (direct child) selector is the problem. In valid HTML, `<tr>` elements live inside `<tbody>`/`<thead>`, not directly inside `<table>`. So `.datatable > tr` matches nothing. Use `.datatable tr` (descendant) instead.

---

## The Correct Idiomatic Approach

**Recommended:**
```js
cy.get('.datatable tr').should('have.length', 4);
```

**With a callback for complex logic:**
```js
cy.get('.datatable tr').should(($rows) => {
    expect($rows).to.have.length(4);
});
```

**Why `.should()` works:** It operates on the resolved DOM elements, not the chainable, and it **automatically retries** until the assertion passes or times out — making tests more robust against timing issues.

---

## Bonus: Other useful length assertions

```js
cy.get('.datatable tbody tr').should('have.length.greaterThan', 2);
cy.get('.datatable tbody tr').should('have.length.lessThan', 6);
cy.get('.datatable tbody tr').should('have.length.within', 3, 6);
```

**Key takeaway:** Always use `.should()` for Cypress assertions — never pass a `cy.*` chainable into a bare `expect()`. The chainable is a future value, not the DOM node(s) themselves.
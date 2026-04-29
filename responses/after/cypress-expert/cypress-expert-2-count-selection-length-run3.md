<!-- after / cypress-expert / cypress-expert-2-count-selection-length / run 3 -->

**Duration**: 36.3s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here's the answer from the Cypress expert:

---

**The idiomatic way** — use `.should('have.length', 4)`:

```js
// Clean, single assertion — no iteration needed
cy.get('.datatable tr').should('have.length', 4);

// Equivalent using .find()
cy.get('.datatable').find('tr').should('have.length', 4);
```

---

**Why your approaches failed:**

**1. `cy.get()` returns a Chainer, not DOM elements**

`cy.get(...)` is asynchronous — it returns a chainable command object that resolves to elements *later*, not immediately. So `expect(cy.get(...))` just checks the Chainer object itself (which has no `length`). You must stay in the Cypress chain:

```js
// Wrong — synchronous expect on an async chainer
expect(cy.get('.datatable').find('tr')).to.have.lengthOf(4);

// Right — .should() is retry-aware and waits for the assertion to pass
cy.get('.datatable').find('tr').should('have.length', 4);
```

**2. `Cypress.$('.datatable > tr')` returned 0 due to the selector**

Most HTML tables have an implicit `<tbody>` inserted by the browser. The `>` direct-child selector (`'.datatable > tr'`) doesn't cross the `<tbody>`, so it finds nothing. Use a descendant selector instead:

```js
// Fails — tbody sits between .datatable and tr
Cypress.$('.datatable > tr')

// Works — selects tr anywhere inside .datatable
Cypress.$('.datatable tr')
```

**3. `.each()` with index check is fragile**

Your original approach (`expect(i).to.be.lessThan(4)`) only verifies the index never exceeds 3, not that there are *exactly* 4 rows. `.should('have.length', 4)` is exact and much clearer.

---

**If you need the count for further logic**, use `.then()`:

```js
cy.get('.datatable tr').then(($rows) => {
  expect($rows).to.have.length(4);
  // $rows.length is available here for conditional logic
});
```

The key mental model: Cypress commands are async and chainable. Use `.should()` for assertions (it retries automatically until passing or timing out), and `.then()` only when you need to work with the actual jQuery element collection.
<!-- after / cypress-expert / cypress-expert-1-test-element-does-not-exist / run 2 -->

**Duration**: 21.0s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here's the answer from the Cypress expert:

---

**Use `should('not.exist')`** — this asserts the element has been fully removed from the DOM.

```js
// Click to show the div
cy.get('[type="checkbox"]').click();
cy.get('.check-box-sub-text').should('exist').and('contain', 'Some text in this div.');

// Click again to remove the div
cy.get('[type="checkbox"]').click();
cy.get('.check-box-sub-text').should('not.exist');
```

**`not.exist` vs `not.be.visible` — which to use:**

| Assertion | Use when... |
|---|---|
| `should('not.exist')` | Element is completely **removed from the DOM** |
| `should('not.be.visible')` | Element stays in DOM but is **hidden** (e.g. `display: none`) |

Since your checkbox removes the div entirely, `should('not.exist')` is correct.

**No manual waits needed** — Cypress automatically retries negative assertions until the element disappears or the timeout is reached, so you don't need `cy.wait()` before the assertion.
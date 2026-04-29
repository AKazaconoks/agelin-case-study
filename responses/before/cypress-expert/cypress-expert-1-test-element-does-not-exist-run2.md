<!-- before / cypress-expert / cypress-expert-1-test-element-does-not-exist / run 2 -->

**Duration**: 26.3s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here's the answer from the Cypress expert:

---

To assert that an element does not exist in the DOM after clicking the checkbox, use `should('not.exist')`:

```js
// Click the checkbox again to hide the element
cy.get('[type="checkbox"]').click();

// Assert that the element no longer exists in the DOM
cy.get('.check-box-sub-text').should('not.exist');
```

## `not.exist` vs `not.be.visible`

These two are commonly confused — here's when to use each:

| Assertion | When to use |
|---|---|
| `should('not.exist')` | Element is **completely removed** from the DOM |
| `should('not.be.visible')` | Element **exists** in the DOM but is hidden via CSS |

For your case (conditional rendering where the div is removed), `not.exist` is the right choice.

## Bonus Tips

**If you want to be more specific with the selector:**
```js
cy.get('.check-box-sub-text').contains('Some text in this div.').should('not.exist');
```

**If the element takes time to disappear (animations, async), use a custom timeout:**
```js
cy.get('.check-box-sub-text', { timeout: 5000 }).should('not.exist');
```

Note that Cypress **automatically retries** assertions until they pass or timeout, so you don't need manual waits or `cy.wait()` — just let `should('not.exist')` do the work.
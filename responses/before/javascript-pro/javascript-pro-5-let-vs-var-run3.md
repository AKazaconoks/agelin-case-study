<!-- before / javascript-pro / javascript-pro-5-let-vs-var / run 3 -->

**Duration**: 53.8s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the answer from the `javascript-pro` agent:

---

## `let` vs `var` in JavaScript — Complete Breakdown

The differences are fundamental to writing correct JavaScript. Here is every key behavioral difference with concrete examples.

---

### 1. Scoping Rules

The most important difference. `var` is **function-scoped**; `let` is **block-scoped** (confined to the nearest `{}`).

```javascript
function demoScoping() {
  if (true) {
    var functionScoped = 'I am var';
    let blockScoped = 'I am let';
  }

  console.log(functionScoped); // "I am var"  — leaks out of the if-block
  console.log(blockScoped);    // ReferenceError: blockScoped is not defined
}
```

---

### 2. Hoisting and the Temporal Dead Zone (TDZ)

Both are hoisted, but behave differently before their declaration line.

`var` is hoisted **and initialized to `undefined`**:

```javascript
console.log(x); // undefined
var x = 10;
```

`let` is hoisted but **not initialized**. Accessing it before the declaration throws a `ReferenceError` — this gap is called the **Temporal Dead Zone (TDZ)**:

```javascript
console.log(y); // ReferenceError: Cannot access 'y' before initialization
let y = 10;
```

The TDZ is intentional — it surfaces bugs caused by using variables before they have meaningful values.

---

### 3. Re-declaration in the Same Scope

`var` silently allows re-declaration (a common source of bugs):

```javascript
var count = 1;
var count = 2; // No error
console.log(count); // 2
```

`let` throws a `SyntaxError` at parse time:

```javascript
let count = 1;
let count = 2; // SyntaxError: Identifier 'count' has already been declared
```

---

### 4. The Classic Loop Closure Bug

With `var`, all iterations share **one binding** — all closures capture the same variable:

```javascript
const funcs = [];
for (var i = 0; i < 3; i++) {
  funcs.push(() => console.log(i));
}
funcs[0](); // 3 — not 0!
funcs[1](); // 3 — not 1!
funcs[2](); // 3 — not 2!
```

With `let`, each iteration gets a **fresh, independent binding**:

```javascript
const funcs = [];
for (let i = 0; i < 3; i++) {
  funcs.push(() => console.log(i));
}
funcs[0](); // 0
funcs[1](); // 1
funcs[2](); // 2
```

---

### 5. Global Object Pollution

At the top level of a script, `var` creates a property on `window`/`globalThis`; `let` does not:

```javascript
var globalVar = 'on window';
let globalLet = 'not on window';

console.log(window.globalVar); // "on window"
console.log(window.globalLet); // undefined
```

---

### Summary Table

| Behavior | `var` | `let` |
|---|---|---|
| Scope | Function | Block |
| Hoisting | Yes, initialized to `undefined` | Yes, but uninitialized (TDZ) |
| Use before declaration | Returns `undefined` | `ReferenceError` |
| Re-declaration in same scope | Allowed | `SyntaxError` |
| Loop iteration binding | Shared across all iterations | Fresh binding per iteration |
| Creates global object property | Yes (at top level) | No |

---

### When to Use Each

**Use `let` (and `const`) exclusively in all modern JavaScript. Never use `var`.**

- `let` makes scope explicit and predictable — `var` leaking out of `if`/`for` blocks is almost never intentional.
- The TDZ makes initialization bugs immediately visible rather than silently returning `undefined`.
- Per-iteration bindings in loops are almost always what you want when combining loops with closures or async callbacks.
- Blocked re-declaration prevents accidental overwrites after refactoring.

**Default to `const`** for any binding that won't be reassigned, reach for `let` when you need reassignment, and only read about `var` for understanding legacy code.
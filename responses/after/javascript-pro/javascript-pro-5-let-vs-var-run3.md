<!-- after / javascript-pro / javascript-pro-5-let-vs-var / run 3 -->

**Duration**: 55.3s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
## `let` vs `var` in JavaScript: A Complete Breakdown

---

### 1. Scoping Rules: Function vs Block

`var` is **function-scoped** — it lives for the duration of the enclosing function, ignoring any inner blocks (`if`, `for`, `while`, `{}`).

`let` is **block-scoped** — it lives only within the nearest pair of `{}` that encloses it.

```js
function scopeDemo() {
  if (true) {
    var x = "I am var";
    let y = "I am let";
  }

  console.log(x); // "I am var"  — leaks out of the if-block
  console.log(y); // ReferenceError: y is not defined
}
```

This is especially dangerous inside loops:

```js
// var: every callback shares the SAME variable
for (var i = 0; i < 3; i++) {
  setTimeout(() => console.log(i), 0); // prints 3, 3, 3
}

// let: each iteration gets its OWN binding
for (let j = 0; j < 3; j++) {
  setTimeout(() => console.log(j), 0); // prints 0, 1, 2
}
```

---

### 2. Hoisting Behavior

Both `var` and `let` are **hoisted**, but they behave very differently once hoisted.

`var` is hoisted **and initialised to `undefined`** immediately.

`let` is hoisted but **not initialised** — accessing it before the declaration line throws a `ReferenceError`.

```js
console.log(a); // undefined  — hoisted and initialised
var a = 10;

console.log(b); // ReferenceError: Cannot access 'b' before initialization
let b = 10;
```

---

### 3. Temporal Dead Zone (TDZ)

The gap between the start of a block and the point where a `let` (or `const`) variable is declared is the **Temporal Dead Zone**. Any read or write inside the TDZ throws a `ReferenceError`.

```js
{
  // --- TDZ for `name` begins here ---
  console.log(typeof name); // ReferenceError (not "undefined" as you might expect!)

  let name = "Alice"; // TDZ ends here
  console.log(name);  // "Alice"
}
```

Even `typeof` — normally safe on undeclared variables — throws inside the TDZ:

```js
console.log(typeof undeclaredVar); // "undefined" — safe

{
  console.log(typeof tdzVar); // ReferenceError — NOT safe
  let tdzVar = 1;
}
```

---

### 4. Re-declaration Rules

`var` allows silent re-declaration in the same scope. `let` throws a `SyntaxError` at parse time.

```js
// var: silent re-declaration
var count = 1;
var count = 2; // no error, just overwrites
console.log(count); // 2

// let: hard parse error
let total = 1;
let total = 2; // SyntaxError: Identifier 'total' has already been declared
```

Re-declaring with `let` in a **nested block** is fine — it creates a new independent binding:

```js
let value = "outer";
{
  let value = "inner"; // new binding
  console.log(value);  // "inner"
}
console.log(value);    // "outer"
```

---

### 5. Global Scope and the `window` Property

Top-level `var` declarations become properties on `window`. Top-level `let` does not.

```js
var globalVar = "I am on window";
let globalLet = "I am NOT on window";

console.log(window.globalVar); // "I am on window"
console.log(window.globalLet); // undefined
console.log(globalLet);        // "I am NOT on window" — still accessible
```

This matters because `var` globals can silently collide with third-party libraries or browser built-ins.

---

### Quick Reference

| Feature | `var` | `let` |
|---|---|---|
| Scope | Function | Block `{}` |
| Hoisted | Yes, initialised as `undefined` | Yes, but uninitialised (TDZ) |
| Temporal Dead Zone | No | Yes |
| Re-declaration in same scope | Silent, allowed | `SyntaxError` |
| Attaches to `window` at global scope | Yes | No |

---

### Practical Recommendation

**Default to `const`.** If a binding needs reassignment, use `let`. Reach for `var` only in legacy codebases or when you specifically need function-scoped hoisting (rare).

- `let`/`const` errors are thrown at parse time or at the exact problem line — bugs surface faster.
- Block scoping matches intuitive variable lifetime (a loop counter shouldn't exist after the loop).
- No `window` pollution keeps the global namespace clean.
- All modern environments support `let`/`const` natively.

```js
const BASE_URL = "https://api.example.com"; // never reassigned → const

async function fetchUsers(ids) {
  const results = [];

  for (const id of ids) {    // const valid in for-of: new binding each iteration
    let retries = 3;          // reassigned → let
    while (retries > 0) {
      try {
        const user = await getUser(id, BASE_URL);
        results.push(user);
        break;
      } catch {
        retries -= 1;
      }
    }
  }

  return results;
}
```
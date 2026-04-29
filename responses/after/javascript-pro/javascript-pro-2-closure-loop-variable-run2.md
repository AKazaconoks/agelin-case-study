<!-- after / javascript-pro / javascript-pro-2-closure-loop-variable / run 2 -->

**Duration**: 76.0s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 76.01s > 60s

---
## Why All Three `console.log` Calls Print `3`

**Root cause: `var` is function-scoped (or globally scoped), not block-scoped.**

When you write `for (var i = 0; ...)`, the variable `i` is hoisted to the enclosing function (or global) scope. There is exactly **one `i` binding** shared by every closure created inside the loop. By the time the second loop calls `funcs[j]()`, the first loop has already finished, leaving `i === 3`. Every function closes over the same single binding, and they all see its final value.

A mental model that makes this concrete:

```javascript
// What the JS engine actually sees after hoisting:
var i;           // one binding, shared by all three closures
var funcs = [];

for (i = 0; i < 3; i++) {
  funcs[i] = function() {
    console.log("My value:", i);  // <-- refers to THE binding above, not a snapshot
  };
}
// i is now 3

funcs[0](); // My value: 3
funcs[1](); // My value: 3
funcs[2](); // My value: 3
```

The closures do not capture the **value** of `i` at the moment the function is created; they capture a **live reference** to the variable itself. The variable has already been incremented to `3` before any function runs.

---

## Solution 1 — `let` in the loop head (recommended, ES6+)

```javascript
const funcs = [];

for (let i = 0; i < 3; i++) {
  funcs[i] = function() {
    console.log("My value:", i);
  };
}

funcs[0](); // My value: 0
funcs[1](); // My value: 1
funcs[2](); // My value: 2
```

**Why it works:** `let` is block-scoped. The spec mandates that a **fresh binding** of `i` is created for each iteration of the loop. Each closure captures its own private copy of `i`, frozen at the value that iteration had when the function was created.

---

## Solution 2 — IIFE (Immediately Invoked Function Expression)

The classical ES5 solution: create a new scope per iteration by immediately invoking a wrapper function and passing the current value of `i` as an argument.

```javascript
var funcs = [];

for (var i = 0; i < 3; i++) {
  funcs[i] = (function(capturedI) {
    return function() {
      console.log("My value:", capturedI);
    };
  })(i);  // <-- i is evaluated NOW, passed as an argument
}

funcs[0](); // My value: 0
funcs[1](); // My value: 1
funcs[2](); // My value: 2
```

**Why it works:** Function parameters are local to the function. `capturedI` is a brand-new binding created with the **current value** of `i` each time the IIFE runs. The inner function closes over `capturedI`, which never changes.

---

## Solution 3 — `Function.prototype.bind`

```javascript
var funcs = [];

function logValue(n) {
  console.log("My value:", n);
}

for (var i = 0; i < 3; i++) {
  funcs[i] = logValue.bind(null, i);  // i is evaluated and baked in NOW
}

funcs[0](); // My value: 0
funcs[1](); // My value: 1
funcs[2](); // My value: 2
```

**Why it works:** `bind` evaluates its pre-filled arguments immediately and stores those values inside the bound function. The variable `i` is read once — at bind time — not at call time.

---

## Solution 4 — `Array.prototype.forEach` (or other functional methods)

```javascript
const funcs = [];

[0, 1, 2].forEach(function(i) {
  funcs[i] = function() {
    console.log("My value:", i);
  };
});

funcs[0](); // My value: 0
funcs[1](); // My value: 1
funcs[2](); // My value: 2
```

**Why it works:** The callback passed to `forEach` is a real function call, so `i` is a **function-local parameter** — a distinct binding per invocation — not a shared `var`. This works even without `let`.

```javascript
// Even more concise with Array.from:
const funcs = Array.from({ length: 3 }, (_, i) =>
  () => console.log("My value:", i)
);
```

---

## Solution 5 — Async / Promise variant

The problem appears identically inside async code when `var` is used:

```javascript
// BROKEN
for (var i = 0; i < 3; i++) {
  setTimeout(() => console.log("My value:", i), i * 100);
}
// prints: 3, 3, 3

// BROKEN — same issue with Promises
const promises = [];
for (var i = 0; i < 3; i++) {
  promises.push(
    new Promise(resolve => setTimeout(() => resolve(i), i * 100))
  );
}
Promise.all(promises).then(console.log); // [3, 3, 3]
```

Switching to `let` fixes both cases with zero structural change:

```javascript
// FIXED with let
for (let i = 0; i < 3; i++) {
  setTimeout(() => console.log("My value:", i), i * 100);
}
// prints: 0, 1, 2  (after respective delays)

// FIXED — Promise variant
const promises = [];
for (let i = 0; i < 3; i++) {
  promises.push(
    new Promise(resolve => setTimeout(() => resolve(i), i * 100))
  );
}
Promise.all(promises).then(console.log); // [0, 1, 2]
```

---

## Best-practice example with JSDoc

```javascript
/**
 * Builds an array of functions where each function logs its creation index.
 *
 * Uses `let` in the loop head to guarantee a per-iteration binding, which
 * means each closure captures an independent copy of `i`.
 *
 * @param {number} count - Number of functions to create.
 * @returns {Array<() => void>} Array of logging functions.
 */
function buildLoggers(count) {
  const funcs = [];

  for (let i = 0; i < count; i++) {
    funcs[i] = function logIndex() {
      console.log("My value:", i);
    };
  }

  return funcs;
}
```

---

## Quick reference

| Solution | Min ES version | Notes |
|---|---|---|
| `let` in loop head | ES2015 | **Preferred** — zero boilerplate |
| IIFE | ES3 | Useful when targeting very old environments |
| `.bind()` | ES5 | Good when the inner function already exists as a named declaration |
| `forEach` / `map` | ES5 | Natural fit when building derived arrays |

**The canonical modern answer is: replace `var` with `let`.** Every other solution is a workaround for the absence of block scoping. `let` creates a fresh, per-iteration binding that each closure captures independently — which is exactly the behavior you want.
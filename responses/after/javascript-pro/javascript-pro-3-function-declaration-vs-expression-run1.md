<!-- after / javascript-pro / javascript-pro-3-function-declaration-vs-expression / run 1 -->

**Duration**: 58.2s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
## Summary

The two forms are a **function expression** (assigned to a variable) and a **function declaration**. They differ in hoisting behavior, scoping rules, naming, and how they interact with modern syntax — all of which have real consequences in production code.

---

## The Core Difference: Hoisting

**Function declarations are fully hoisted.** The entire function body is available anywhere in its enclosing scope, even before the line where it appears.

**Function expressions are not.** Only the variable binding is hoisted (to `undefined` if `var`, or into a temporal dead zone if `let`/`const`). Calling it before the assignment throws.

```js
// --- HOISTING ---

// Works: declaration is hoisted in full
console.log(square(5)); // 25

function square(n) {
  return n * n;
}

// Throws: only the `var` binding is hoisted, not the value
try {
  console.log(cube(5)); // TypeError: cube is not a function
} catch (e) {
  console.log(e.message);
}

var cube = function(n) {
  return n * n * n;
};

// --- NAMING ---

// Anonymous expression: .name inferred from the variable
var greet = function() { return "hello"; };
console.log(greet.name); // "greet"  (inferred)

// Named expression: has its own internal name for stack traces
var greetNamed = function greetInternal() { return "hello"; };
console.log(greetNamed.name);    // "greetInternal"
// greetInternal is NOT accessible outside the expression:
try {
  greetInternal();
} catch (e) {
  console.log(e.message); // greetInternal is not defined
}

// --- BLOCK SCOPING (strict mode) ---
// In strict mode, function declarations inside blocks are block-scoped.
"use strict";
{
  function blockFn() { return "inside block"; }
  console.log(blockFn()); // "inside block"
}
try {
  console.log(blockFn()); // ReferenceError in strict mode
} catch (e) {
  console.log(e.message);
}

// --- CONDITIONAL / RUNTIME DEFINITION ---
// Only expressions can be conditionally assigned at runtime.
var handler = Math.random() > 0.5
  ? function() { return "path A"; }
  : function() { return "path B"; };

console.log(handler());

// --- IIFE (Immediately Invoked Function Expression) ---
// Only expressions can be immediately invoked inline.
var result = (function(x) { return x * 2; })(21);
console.log(result); // 42

// --- ARROW FUNCTIONS (modern expression form) ---
// Arrow functions are always expressions, never declarations.
// They also do not bind their own `this`, `arguments`, or `new.target`.

const double = (n) => n * 2;
console.log(double(7)); // 14

function Timer() {
  this.ticks = 0;
  // Arrow captures `this` from Timer's scope — no .bind() needed
  setInterval(() => {
    this.ticks++;
  }, 1000);
}

// `arguments` object does NOT exist in arrow functions
const arrowArgs = () => {
  try {
    console.log(arguments);
  } catch (e) {
    console.log("No `arguments` in arrow functions:", e.message);
  }
};
arrowArgs();
```

---

## Decision Guide

| Concern | Declaration | Expression (`const`/`let`) |
|---|---|---|
| Available before its line? | Yes (hoisted) | No (TDZ or undefined) |
| Can be conditional / runtime? | No | Yes |
| Appears in stack traces by name? | Always | Yes if named, inferred otherwise |
| Block-scoped in strict mode? | Yes | Yes (with `let`/`const`) |
| Can be an arrow function? | No | Yes |
| Usable as a callback inline? | No | Yes |

---

## Modern Best Practices

- **Prefer `const` + arrow function for callbacks and utilities** that do not need their own `this` or `arguments`:

  ```js
  const add = (a, b) => a + b;
  ```

- **Use function declarations for top-level, named, self-documenting functions** — their hoisting is intentional and their names always appear in stack traces:

  ```js
  function processOrder(order) { /* ... */ }
  ```

- **Never use `var` for function expressions.** Use `const` (the function reference should not be reassigned) or `let` only when you genuinely need to reassign the variable later.

- **Name your function expressions** when assigning to variables that will be passed elsewhere, so stack traces are readable:

  ```js
  const handleClick = function handleClick(event) { /* ... */ };
  ```

- **Avoid relying on declaration hoisting** as a code-organisation strategy. It makes call-sites appear before definitions, which readers find confusing. Structure files so dependencies are defined before they are used.

---

## Key Notes

- The temporal dead zone (TDZ) for `let`/`const` means a `const` function expression is arguably *safer* than `var` — calling it before assignment is a hard `ReferenceError` rather than a silent `TypeError: undefined is not a function`.
- Named function expressions expose their internal name only **inside** the function body itself (useful for recursion without relying on the outer variable name).
- Arrow functions are syntactically expressions and therefore always carry all expression characteristics: no hoisting, inline-assignable, block-scopeable with `const`/`let`.
- In non-strict mode, function declarations inside `if`/`for` blocks have implementation-defined (unreliable) behavior across engines — another reason to prefer `const` expressions for conditional definitions.
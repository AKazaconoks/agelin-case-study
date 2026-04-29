<!-- before / javascript-pro / javascript-pro-3-function-declaration-vs-expression / run 2 -->

**Duration**: 64.2s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 64.23s > 60s

---
## Function Declarations vs Function Expressions in JavaScript

These two forms have a formal name and meaningfully different runtime behavior.

---

### 1. Formal Names

```javascript
// Function Declaration
function functionTwo() {
    // Some code
}

// Function Expression (anonymous, assigned to a var)
var functionOne = function() {
    // Some code
};
```

A **function declaration** is a statement. A **function expression** is a value — it produces a function object that can be assigned, passed, or returned.

---

### 2. Hoisting Behavior

This is the most consequential difference day-to-day.

**Function declarations are fully hoisted.** The entire function body is moved to the top of its enclosing scope before any code runs. You can call it before the line where it appears.

```javascript
sayHello(); // Works fine — "Hello"

function sayHello() {
    console.log('Hello');
}
```

**Function expressions are not fully hoisted.** When using `var`, the variable declaration is hoisted (as `undefined`), but the function value is not assigned until that line executes.

```javascript
greet(); // TypeError: greet is not a function

var greet = function() {
    console.log('Hello');
};
```

What the engine actually sees at runtime for the `var` case:

```javascript
var greet; // hoisted, value is undefined
greet();   // TypeError: undefined is not a function
greet = function() { console.log('Hello'); };
```

With `let` or `const`, there is no hoisting grace period at all — you get a `ReferenceError` due to the temporal dead zone.

---

### 3. Scope Differences (var vs let/const)

The `var` in the original example is a separate concern from the function expression itself. You can assign a function expression to any binding.

```javascript
var fn1 = function() {};   // function-scoped, leaks out of blocks
let fn2 = function() {};   // block-scoped
const fn3 = function() {}; // block-scoped, cannot be reassigned (recommended)
```

**Avoid function declarations inside blocks** — their behavior is inconsistent across strict/sloppy mode. Prefer `const fn = function() {}` inside blocks.

---

### 4. Named vs Anonymous Function Expressions

Function expressions can carry an optional name. This affects stack traces significantly.

```javascript
// Anonymous — stack traces show "<anonymous>"
const processUser = function() { throw new Error('oops'); };

// Named — stack traces show the function's own name
const processUser = function processUser() { throw new Error('oops'); };
```

The internal name is also safe for recursion, since it doesn't depend on the outer variable (which could be reassigned).

Modern V8 does infer names for simple assignments (`const foo = function() {}` often appears as `foo` in traces), but inference is not guaranteed in all positions (e.g., inside arrays or passed directly as arguments).

---

### 5. Syntactic Validity

Function expressions can appear anywhere a value is expected. Function declarations cannot.

```javascript
// As a callback
setTimeout(function() { console.log('done'); }, 1000);

// IIFE
(function() { const privateVar = 'hidden'; })();

// Returned from a function (closure)
function makeMultiplier(x) {
    return function(y) { return x * y; };
}

// Conditionally assigned
const handler = condition
    ? function handleA() { /* ... */ }
    : function handleB() { /* ... */ };
```

---

### 6. Arrow Functions: The Modern Third Option

Arrow functions (ES6+) are always expressions with two key behavioral differences beyond shorter syntax:

**No own `this`** — they close over the `this` of the enclosing lexical scope:

```javascript
// Problem with regular function in a class
function Timer() {
    this.seconds = 0;
    setInterval(function() {
        this.seconds++; // Wrong `this`
    }, 1000);
}

// Arrow function captures outer `this` correctly
function Timer() {
    this.seconds = 0;
    setInterval(() => {
        this.seconds++; // Correct
    }, 1000);
}
```

**No own `arguments` object** and **cannot be used as constructors**.

**When to prefer arrow functions:** callbacks, array methods, anywhere inside a class method where you need to preserve the instance `this`, short single-expression transforms.

**When not to use arrow functions:** object methods where `this` should refer to the object, constructor functions, generator functions.

---

### 7. Clear Recommendation

| Situation | Recommendation |
|---|---|
| Top-level named utility function | `function` declaration or `const` expression — pick one and be consistent |
| Callback or inline function | Arrow function |
| Object method | Method shorthand `{ method() {} }` |
| Class method | `method() {}` inside `class` body |
| Must preserve `this` from outer scope | Arrow function |
| Constructor function | `function` declaration or expression (never arrow) |
| Conditionally defined function | `const` with function expression |
| IIFE | Arrow IIFE: `(() => { ... })()` |

**Avoid `var` entirely.** Use `const` by default, `let` only when the binding must be reassigned. This eliminates the hoisting confusion that bites most people.

The real reason the previous developer mixed both forms is almost certainly habit or inconsistency rather than deliberate design. Neither is inherently wrong, but on a maintained codebase, **consistency matters more than which form you choose** — pick a convention and apply it uniformly.
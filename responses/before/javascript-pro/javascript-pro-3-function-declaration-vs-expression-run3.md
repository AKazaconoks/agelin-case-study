<!-- before / javascript-pro / javascript-pro-3-function-declaration-vs-expression / run 3 -->

**Duration**: 61.9s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 61.94s > 60s

---
Here's a thorough breakdown from the javascript-pro agent:

---

## Function Declaration vs Function Expression in JavaScript

These two forms have distinct names, behaviors, and trade-offs.

---

### 1. Technical Names

```javascript
// Function Expression
var functionOne = function() {};

// Function Declaration
function functionTwo() {}
```

The key syntactic rule: if `function` is the **first token** in a statement, it's a declaration. Otherwise, it's an expression.

---

### 2. Hoisting — The Most Critical Difference

**Function declarations are fully hoisted** — both the name and the body are available from the top of their scope:

```javascript
sayHello(); // Works — "Hello"

function sayHello() {
    console.log("Hello");
}
```

**Function expressions are not fully hoisted.** With `var`, only the variable declaration is hoisted (as `undefined`):

```javascript
greet(); // TypeError: greet is not a function

var greet = function() {
    console.log("Hello");
};
```

With `const`/`let`, calling before the line of assignment throws a `ReferenceError` due to the Temporal Dead Zone (TDZ).

---

### 3. Named Expressions and Debugging

Anonymous expressions show as `(anonymous)` in stack traces. Named function expressions give you a real name:

```javascript
// Named function expression — name visible in stack traces and usable for recursion
var factorial = function factorial(n) {
    return n <= 1 ? 1 : n * factorial(n - 1);
};
```

The name is accessible *inside* the function for recursion but **not** in the outer scope.

---

### 4. When to Use Each

**Prefer function expressions (`const`) for:**
- Conditionally assigning a function
- IIFEs: `(function() { ... })()`
- Callbacks where the function is a value
- Preventing reassignment with `const`

**Prefer function declarations for:**
- Top-level named utilities — hoisting lets helpers sit *below* the code that calls them, improving readability
- Recursive functions — they're inherently named and self-referential

---

### 5. `this`, `arguments`, and Strict Mode

Regular function declarations and regular function expressions behave **identically** regarding `this` and `arguments` — both are dynamic, determined by the call site. Strict mode affects both the same way (`this` is `undefined` on unbound calls rather than the global object).

---

### 6. Modern ES6+ — Arrow Functions and `const`

Arrow functions are the most common modern replacement for expression callbacks, but they are **not interchangeable**:

| Feature | Declaration | Expression | Arrow |
|---|---|---|---|
| Fully hoisted | Yes | No | No |
| Own `this` (dynamic) | Yes | Yes | No (lexical) |
| `arguments` object | Yes | Yes | No |
| Can use `new` | Yes | Yes | No |
| Block-scoped | Strict mode only | With `let`/`const` | With `let`/`const` |

Always prefer `const` over `var` for function expressions — you get block scoping, TDZ protection, and no accidental reassignment.

---

**Practical rule of thumb:** Use `const` + arrow functions for callbacks and short utilities. Use function declarations for top-level named functions where hoisting aids readability. Use named function expressions when you need a value-position function with a reliable name in stack traces.
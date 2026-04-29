<!-- before / javascript-pro / javascript-pro-3-function-declaration-vs-expression / run 1 -->

**Duration**: 67.9s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 67.89s > 60s

---
Here's a thorough breakdown from the javascript-pro agent:

---

## Function Declaration vs Function Expression in JavaScript

These two patterns have formal names, meaningfully different runtime behavior, and real consequences for debugging and code organization.

---

### 1. Technical Names

```javascript
var functionOne = function() { /* ... */ };  // Function Expression
function functionTwo() { /* ... */ }         // Function Declaration
```

A **function declaration** is a statement. A **function expression** is a value assigned to a variable. That distinction drives every difference below.

---

### 2. Hoisting Behavior

This is the most practically important difference.

**Function declarations are fully hoisted** — the entire function body is moved to the top of its scope before any code runs. You can call it before it appears in source:

```javascript
sayHello(); // Works fine — "Hello"

function sayHello() {
    console.log("Hello");
}
```

**Function expressions are not fully hoisted.** Only the variable declaration is hoisted, not the assignment. The variable holds `undefined` until execution reaches it:

```javascript
greet(); // TypeError: greet is not a function

var greet = function() {
    console.log("Hi");
};
```

The runtime sees this as:

```javascript
var greet;   // hoisted, value is undefined
greet();     // TypeError
greet = function() { console.log("Hi"); };
```

---

### 3. Named vs Anonymous Expressions and Stack Traces

A bare function expression is technically anonymous, though engines often infer a name from the variable. For reliable stack traces and self-reference, use a **named function expression**:

```javascript
// Named — always shows "processData" in stack traces
var doWork = function processData() {
    throw new Error("oops");
};

// Also enables safe self-reference for recursion
var factorial = function computeFactorial(n) {
    if (n <= 1) return 1;
    return n * computeFactorial(n - 1);
};
```

Note: the named expression's identifier is scoped only to the function body, not the outer scope.

---

### 4. Conditional Definitions and Block Scoping

**Function declarations inside blocks are problematic** — behavior varies across engines and is an error in strict mode:

```javascript
// DO NOT DO THIS
if (condition) {
    function doThing() { return "A"; }  // non-standard, inconsistent
}
```

**Function expressions inside blocks are safe and predictable:**

```javascript
const doThing = condition
    ? function() { return "A"; }
    : function() { return "B"; };
```

---

### 5. `const`/`let` vs `var` for Expressions (Modern JS)

Modern code should use `const` for function expressions:

| Behavior | `var` | `const`/`let` |
|---|---|---|
| Scoping | Function-scoped | Block-scoped |
| Early access | `undefined` | `ReferenceError` (TDZ) |
| Redeclaration | Allowed | Blocked |

```javascript
// Modern — block-scoped, prevents reassignment
const calculate = function() { /* ... */ };
```

---

### 6. Arrow Functions: The Third Variant

Arrow functions are always expressions and have key behavioral differences:

```javascript
const add = (a, b) => a + b;
```

**They do not have their own `this`** — they lexically inherit it, making them ideal for callbacks:

```javascript
class Timer {
    start() {
        // Arrow correctly captures 'this' from start()'s scope
        setInterval(() => { this.seconds++; }, 1000);
    }
}
```

Arrow functions also have no `arguments` object, cannot be constructors, and cannot be generators.

---

### 7. Practical Guidance

| Use case | Recommendation |
|---|---|
| General-purpose functions | `const fn = function fnName() {}` |
| Callbacks, array methods | Arrow functions |
| Class methods needing `this` closure | Arrow functions |
| Mutually recursive top-level functions | Function declarations |
| Conditional definitions | `const`/`let` expressions |

**Full comparison table:**

| Feature | Declaration | `var` Expression | `const` Expression | Arrow |
|---|---|---|---|---|
| Hoisted (callable before definition) | Yes | No (`undefined`) | No (`ReferenceError`) | No (`ReferenceError`) |
| Block-scoped | No | No | Yes | Yes |
| Own `this` | Yes | Yes | Yes | No (lexical) |
| Own `arguments` | Yes | Yes | Yes | No |
| Usable as constructor | Yes | Yes | Yes | No |
| Named in stack traces | Always | Only if named | Only if named | Inferred |
| Safe in conditional blocks | No | Yes | Yes | Yes |

**Bottom line:** The previous developer likely mixed styles out of habit or convention. In a modern codebase, standardize on `const` expressions and arrow functions, reserving declarations for cases where hoisting or mutual recursion genuinely calls for them.
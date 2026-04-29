<!-- after / javascript-pro / javascript-pro-3-function-declaration-vs-expression / run 2 -->

**Duration**: 60.1s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 60.13s > 60s

---
## Function Declarations vs Function Expressions in JavaScript

---

### 1. The Core Difference: Hoisting

**Function declarations** are **fully hoisted** — both the name and body are available before any code runs. **`var` function expressions** are only partially hoisted — the variable binding is hoisted as `undefined`, not the function itself.

```js
// Declaration: safe to call before it appears in source
sayHello(); // "Hello!" ✓

function sayHello() {
  console.log("Hello!");
}

// var expression: calling before assignment throws
try {
  greet(); // TypeError: greet is not a function
} catch (e) {
  console.error(e.message);
}

var greet = function () {
  console.log("Hi!");
};
// At the call site above, `greet` is `undefined` — not yet a function.
```

---

### 2. `const`/`let` Expressions Eliminate the `var` Trap

With `const` or `let`, there's no silent `undefined` window. You get a `ReferenceError` (Temporal Dead Zone) immediately — a far clearer failure than "not a function":

```js
try {
  greetModern(); // ReferenceError: Cannot access 'greetModern' before initialization
} catch (e) {
  console.error(e.message);
}

const greetModern = function () {
  console.log("Hello, modern world!");
};
```

**Rule for 2024+:** Never use `var` for function expressions. Use `const` by default (prevents accidental reassignment), `let` only when you need to rebind.

---

### 3. Named vs Anonymous Function Expressions

A function expression can be **named** — this matters for stack traces, recursion, and `Function.name`:

```js
// Named expression — "processItems" always appears in stack traces
const processItems = function processItems(items) {
  if (items.length === 0) throw new Error("boom");
};

// The inner name is scoped ONLY to the function body — perfect for recursion
const factorial = function factorial(n) {
  if (n <= 1) return 1;
  return n * factorial(n - 1); // refers to the inner binding
};

console.log(factorial.name); // "factorial"
```

Modern engines infer `.name` from the `const` assignment for anonymous expressions, but an explicit name is more robust (inference breaks inside ternaries, object literals, etc.).

---

### 4. Arrow Functions: The Modern Third Form

Arrow functions (`=>`) are expressions with two **behavioral** differences from `function`, not just syntax sugar:

| Feature | `function` | Arrow `=>` |
|---|---|---|
| Own `this` binding | Yes | No — inherits from enclosing scope |
| `arguments` object | Yes | No — use rest `...args` |
| Can use `new` | Yes | No — TypeError |
| `prototype` property | Yes | No |

```js
class Timer {
  #count = 0;
  start() {
    setInterval(() => {
      this.#count++; // ✓ arrow inherits `this` from start()
    }, 1000);
  }
}

// Arrow with implicit return — great for pure transforms
const double = (x) => x * 2;
[1, 2, 3].map(double); // [2, 4, 6]
```

---

### 5. Practical Decision Guide

```js
// ✅ Function declaration — top-level named logic, hoisting is an asset
function calculateTax(amount, rate) {
  return amount * rate;
}

// ✅ const arrow — callbacks, transforms, anything needing outer `this`
const active = users.filter((u) => u.active);

// ✅ const named expression — stored, recursive, or stack-trace-friendly value
const retry = function retry(fn, attempts) {
  return fn().catch((err) => {
    if (attempts <= 1) throw err;
    return retry(fn, attempts - 1);
  });
};

// ❌ var expression — avoid; partial hoisting is a footgun
var oldStyle = function () {}; // use const instead

// ❌ Arrow as a method — `this` won't be the object
const obj = {
  value: 42,
  getValue: () => this?.value,     // ❌ wrong `this`
  getValueCorrect() { return this.value; }, // ✅
};
```

---

### Summary

| | `function` declaration | `var` expression | `const`/`let` expression | Arrow `=>` |
|---|---|---|---|---|
| Fully hoisted | Yes | Name only (`undefined`) | No (TDZ) | No (TDZ) |
| Own `this` | Yes | Yes | Yes | No |
| `new`-able | Yes | Yes | Yes | No |
| Use in 2024+ | Top-level logic | **Never** | Stored callbacks | Inline callbacks |

**Bottom line:** Use **function declarations** for top-level named functions (hoisting is a feature, not a bug). Use **`const` arrow functions** for callbacks and inline expressions. Use **`const` named function expressions** when you need a stored, recursive, or clearly-named callable value. Retire `var` entirely.
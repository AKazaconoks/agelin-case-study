<!-- before / javascript-pro / javascript-pro-5-let-vs-var / run 1 -->

**Duration**: 43.9s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the full answer from the `javascript-pro` agent:

---

## `let` vs `var` in JavaScript — Complete Breakdown

### 1. Scope

The most important difference. `var` is **function-scoped**; `let` is **block-scoped**.

```javascript
function scopeDemo() {
  if (true) {
    var x = 'var';   // scoped to the entire function
    let y = 'let';   // scoped to this if-block only
  }

  console.log(x); // 'var'
  console.log(y); // ReferenceError: y is not defined
}
```

`var` leaks out of `if`, `for`, `while`, and `try/catch` blocks. `let` does not.

---

### 2. Hoisting Behavior

Both are hoisted, but differently. `var` is hoisted **and initialized** to `undefined`. `let` is hoisted but **not initialized** — accessing it before its declaration throws a `ReferenceError`.

```javascript
console.log(a); // undefined
console.log(b); // ReferenceError: Cannot access 'b' before initialization

var a = 1;
let b = 2;
```

---

### 3. Temporal Dead Zone (TDZ)

The period between the start of a block and the `let` declaration line is the **Temporal Dead Zone**. Any access in this zone throws a `ReferenceError`.

```javascript
{
  // TDZ for 'value' begins here
  console.log(typeof value); // ReferenceError (unlike undeclared vars, which return 'undefined')

  let value = 42;            // TDZ ends here
}
```

---

### 4. Re-declaration

`var` silently allows re-declaration in the same scope. `let` throws a `SyntaxError`.

```javascript
var name = 'Alice';
var name = 'Bob';     // fine

let city = 'Paris';
let city = 'Rome';    // SyntaxError: Identifier 'city' has already been declared
```

---

### 5. Global Object Property

Top-level `var` creates a property on `globalThis`. `let` does not.

```javascript
var globalVar = 'yes';
let globalLet = 'no';

console.log(globalThis.globalVar); // 'yes'
console.log(globalThis.globalLet); // undefined
```

---

### 6. Loop Iteration Binding

`var` creates **one shared binding** for the entire loop. `let` creates **a new binding per iteration** — eliminating the classic closure-in-a-loop bug.

```javascript
// var — all callbacks see the final value of i
for (var i = 0; i < 3; i++) {
  setTimeout(() => console.log(i), 100);
}
// Output: 3, 3, 3

// let — each callback captures its own i
for (let i = 0; i < 3; i++) {
  setTimeout(() => console.log(i), 100);
}
// Output: 0, 1, 2
```

---

### Summary Table

| Behavior | `var` | `let` |
|---|---|---|
| Scope | Function / Global | Block |
| Hoisting | Hoisted + initialized to `undefined` | Hoisted, in TDZ (not initialized) |
| Access before declaration | `undefined` | `ReferenceError` |
| Re-declaration in same scope | Allowed | `SyntaxError` |
| Attaches to global object | Yes | No |
| Per-iteration binding in loops | No (shared) | Yes (new each iteration) |

---

### When to Use Which

- **Default to `let`** in all modern JavaScript — tighter scoping, TDZ safety, and correct loop closure behavior.
- **Prefer `const`** over `let` when the binding won't be reassigned.
- **Use `var`** only when maintaining legacy code or intentionally needing function-scope semantics. In greenfield ES6+ code, there is virtually no reason for `var`.
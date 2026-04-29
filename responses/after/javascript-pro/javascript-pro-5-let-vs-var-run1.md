<!-- after / javascript-pro / javascript-pro-5-let-vs-var / run 1 -->

**Duration**: 47.3s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the javascript-pro agent's answer:

---

## `var` vs `let` in JavaScript — every difference explained

---

### 1. Scoping rules

`var` is **function-scoped** (or globally scoped if declared outside a function). `let` is **block-scoped** — confined to the nearest pair of `{}`.

```js
function testVar() {
  if (true) {
    var x = 'var inside block';
  }
  console.log(x); // "var inside block" — leaked out of the if-block
}

function testLet() {
  if (true) {
    let y = 'let inside block';
  }
  console.log(y); // ReferenceError: y is not defined
}
```

The most common real-world bug this causes is with `for` loops:

```js
// var: all callbacks share the same `i` — it's already 3 by the time they run
for (var i = 0; i < 3; i++) {
  setTimeout(() => console.log(i), 0); // prints: 3, 3, 3
}

// let: each iteration gets its own binding of `i`
for (let i = 0; i < 3; i++) {
  setTimeout(() => console.log(i), 0); // prints: 0, 1, 2
}
```

---

### 2. Hoisting behavior

Both `var` and `let` are **hoisted** to the top of their scope, but they differ in whether they are **initialized** during hoisting.

`var` is hoisted **and initialized to `undefined`**, so reading it before the declaration gives `undefined` instead of an error:

```js
console.log(a); // undefined  (hoisted + initialized)
var a = 5;
console.log(a); // 5
```

`let` is hoisted but **not initialized**. The variable exists in the scope from the start of the block, but accessing it before the `let` line throws a `ReferenceError`:

```js
console.log(b); // ReferenceError: Cannot access 'b' before initialization
let b = 5;
```

---

### 3. Temporal Dead Zone (TDZ)

The gap between the start of a block and the `let`/`const` declaration line is called the **Temporal Dead Zone**. Any access to the variable inside the TDZ — including `typeof` — throws a `ReferenceError`.

```js
{
  // --- TDZ begins for `value` ---
  console.log(typeof value); // ReferenceError (not "undefined" as with var!)
  let value = 42;            // TDZ ends here
  // --- safe to use `value` below ---
  console.log(value);        // 42
}
```

Compare with `var`, where `typeof` is always safe:

```js
console.log(typeof undeclaredOrVar); // "undefined" — never throws
```

The TDZ exists to catch bugs where code relies on a variable before it has been set to a meaningful value.

---

### 4. Re-declaration in the same scope

`var` silently allows re-declaring the same name in the same scope — a common source of bugs in large files:

```js
var count = 1;
var count = 2; // no error, silently overwrites the first declaration
console.log(count); // 2
```

`let` throws a `SyntaxError` at **parse time** (before the code even runs) if you try to declare the same name twice in the same block:

```js
let count = 1;
let count = 2; // SyntaxError: Identifier 'count' has already been declared
```

Re-*assignment* (without `let`) is still allowed:

```js
let count = 1;
count = 2; // fine — this is assignment, not re-declaration
```

---

### 5. Global object property creation

When `var` is used at the top level of a script (not a module), it creates a property on the global object (`window` in browsers, `globalThis` everywhere):

```js
var globalVar = 'I am on globalThis';
console.log(globalThis.globalVar); // "I am on globalThis"

let globalLet = 'I am NOT on globalThis';
console.log(globalThis.globalLet); // undefined
```

This matters because `var`-created globals can accidentally overwrite built-in browser properties (e.g., `var name = 42` clobbers `window.name`), and they are visible across scripts sharing the same page. `let` avoids both problems.

---

### Summary table

| Behavior | `var` | `let` |
|---|---|---|
| Scope | Function / global | Block `{}` |
| Hoisted | Yes, initialized to `undefined` | Yes, but **not** initialized (TDZ) |
| Read before declaration | `undefined` | `ReferenceError` |
| Re-declaration in same scope | Allowed (silent) | `SyntaxError` |
| Adds property to `globalThis` | Yes (at top level) | No |
| Safe in `for`-loop closures | No | Yes |

---

### Practical recommendation

**Default to `let` (or `const`) for all new code.** The block scoping, TDZ errors, and re-declaration ban catch real bugs at the earliest possible moment rather than letting them surface as mysterious runtime values.

Use `var` only when you explicitly need one of its two unique behaviors:

1. You need a variable to be accessible across multiple blocks within the same function and you want that intent visible at the declaration site (though a `let` at the top of the function is clearer).
2. You are writing a browser script (not a module) and intentionally want to export a name onto `globalThis` for other scripts to consume — though an explicit `globalThis.myName = ...` assignment communicates that intent far more clearly anyway.

In practice, `var` has no use case that `let` or `const` does not cover more safely. Most modern style guides (Airbnb, Google, StandardJS) ban `var` entirely via ESLint's `no-var` rule.
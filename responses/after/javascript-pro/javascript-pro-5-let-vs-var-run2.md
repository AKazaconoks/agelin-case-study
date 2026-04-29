<!-- after / javascript-pro / javascript-pro-5-let-vs-var / run 2 -->

**Duration**: 42.7s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
## `let` vs `var` in JavaScript — a complete breakdown

---

### 1. Scoping rules

`var` is **function-scoped** (or globally scoped if declared outside a function). `let` is **block-scoped** — any pair of `{}` creates a new scope.

```js
function scopeDemo() {
  var x = 'function';
  let y = 'function';

  if (true) {
    var x = 'block';  // same variable — overwrites the outer x
    let y = 'block';  // different variable — lives only inside this if-block
    console.log(x);   // 'block'
    console.log(y);   // 'block'
  }

  console.log(x);     // 'block'  <-- var leaked out of the if-block
  console.log(y);     // 'function'  <-- let was contained
}
scopeDemo();
```

The `var` leak is the single biggest source of subtle bugs that `let` eliminates.

---

### 2. Hoisting behavior

Both `var` and `let` are **hoisted**, but differently.

`var` is hoisted **and initialized to `undefined`**, so reads before the declaration silently return `undefined`. `let` is hoisted but **not initialized**, causing a `ReferenceError` if accessed early.

```js
console.log(a); // undefined  — hoisted, initialized to undefined
var a = 1;

console.log(b); // ReferenceError: Cannot access 'b' before initialization
let b = 2;
```

---

### 3. Temporal Dead Zone (TDZ)

The period between the start of a block and a `let`/`const` declaration being reached is the **Temporal Dead Zone**. Any access in this window throws a `ReferenceError` — even `typeof`.

```js
{
  // TDZ for `value` starts here
  console.log(typeof value); // ReferenceError — not safe inside TDZ
  let value = 42;            // TDZ ends here
}

// Compare with var:
console.log(typeof thing);   // 'undefined' — no error
var thing = 1;
```

---

### 4. Re-declaration

`var` silently allows re-declaring the same name. `let` throws a `SyntaxError` at parse time.

```js
var name = 'Alice';
var name = 'Bob';   // fine — silently replaces
console.log(name);  // 'Bob'

let city = 'Paris';
let city = 'Rome';  // SyntaxError: Identifier 'city' has already been declared
```

---

### 5. Global object property creation

A top-level `var` attaches to `globalThis`. `let` does not.

```js
var globalVar = 'I am on globalThis';
let globalLet = 'I am NOT on globalThis';

console.log(globalThis.globalVar); // 'I am on globalThis'
console.log(globalThis.globalLet); // undefined
```

---

### 6. Loops and closures — the classic gotcha

With `var`, all loop iterations **share the same variable**. With `let`, each iteration gets its **own fresh binding**.

```js
// var: broken
for (var i = 0; i < 3; i++) {
  setTimeout(() => console.log('var:', i), 0);
}
// Prints: var: 3, var: 3, var: 3

// let: correct
for (let j = 0; j < 3; j++) {
  setTimeout(() => console.log('let:', j), 0);
}
// Prints: let: 0, let: 1, let: 2
```

`let` in a `for` loop header creates a new binding per iteration — specified behavior, not a trick.

---

### Summary

| Behavior | `var` | `let` |
|---|---|---|
| Scope | Function / global | Block (`{}`) |
| Hoisted & initialized | Yes — to `undefined` | Hoisted, TDZ — not initialized |
| Re-declaration | Allowed | `SyntaxError` |
| Attaches to `globalThis` | Yes (top-level) | No |
| Per-iteration binding in loops | No — shared | Yes — fresh per iteration |

---

### Recommendation

**Use `const` by default. Use `let` when reassignment is needed. Avoid `var` in new code.**

```
const  >  let  >  var
```

`var` is only warranted for specific legacy/compatibility constraints — in modern JavaScript there is almost no reason to reach for it.
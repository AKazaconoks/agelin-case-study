<!-- before / javascript-pro / javascript-pro-5-let-vs-var / run 2 -->

**Duration**: 47.5s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the full answer from the `javascript-pro` agent:

---

## `let` vs `var` in JavaScript — Full Breakdown

This is one of the most important distinctions to understand in modern JavaScript.

---

### 1. Scoping Rules

The fundamental difference: `var` is **function-scoped**, while `let` is **block-scoped** (any `{}`).

```javascript
function scopeDemo() {
  if (true) {
    var insideIf = 'var leaks out of the if block';
    let alsoInsideIf = 'let stays inside the if block';
  }

  console.log(insideIf);     // "var leaks out of the if block" -- still accessible!
  console.log(alsoInsideIf); // ReferenceError: alsoInsideIf is not defined
}
```

---

### 2. Hoisting Behavior

Both are hoisted, but differently. `var` is hoisted **and initialized to `undefined`**; `let` is hoisted but **not initialized**, causing a `ReferenceError` if accessed early:

```javascript
console.log(x); // undefined  (no error)
var x = 10;

console.log(y); // ReferenceError: Cannot access 'y' before initialization
let y = 10;
```

---

### 3. The Temporal Dead Zone (TDZ)

The region between the block start and the `let` declaration is called the **Temporal Dead Zone**. Accessing the variable there throws a `ReferenceError` — even with `typeof`:

```javascript
{
  console.log(typeof value); // ReferenceError (NOT "undefined" like with undeclared vars!)
  let value = 42;            // TDZ ends here
}
```

---

### 4. Re-declaration Rules

`var` silently allows re-declaration; `let` throws a `SyntaxError`:

```javascript
var name = 'Alice';
var name = 'Bob'; // No error -- silently overwrites

let name = 'Alice';
let name = 'Bob'; // SyntaxError: Identifier 'name' has already been declared
```

---

### 5. Global Object Property Creation

At the top level, `var` attaches to the global object (`window`); `let` does not:

```javascript
var globalVar = 'here';
let globalLet = 'here';

console.log(window.globalVar); // "here"
console.log(window.globalLet); // undefined
```

---

### 6. Loop Closure Behavior (The Classic Bug)

With `var`, all loop closures share one binding. With `let`, each iteration gets its own:

```javascript
// var: all callbacks see the final value of i
for (var i = 0; i < 3; i++) { timers.push(() => console.log(i)); }
timers.forEach(fn => fn()); // 3, 3, 3

// let: each iteration captures its own j
for (let j = 0; j < 3; j++) { timers2.push(() => console.log(j)); }
timers2.forEach(fn => fn()); // 0, 1, 2
```

---

### Quick Reference

| Feature | `var` | `let` |
|---|---|---|
| Scope | Function | Block `{}` |
| Hoisted & initialized | Yes, to `undefined` | Hoisted, but **not** initialized (TDZ) |
| Temporal Dead Zone | No | Yes |
| Re-declaration in same scope | Allowed | `SyntaxError` |
| Creates global object property | Yes (at top level) | No |
| Loop closure behavior | Shared binding | Per-iteration binding |

---

### Practical Guidance

- **Use `const` by default** — for anything that won't be reassigned.
- **Use `let`** when you need reassignment.
- **Avoid `var` in all new code** — its behaviors exist only for legacy compatibility.

```javascript
const API_URL = 'https://api.example.com'; // won't be reassigned
let retryCount = 0;                         // will be reassigned
retryCount++;
```
<!-- before / javascript-pro / javascript-pro-2-closure-loop-variable / run 1 -->

**Duration**: 74.1s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 74.09s > 60s

---
## Root Cause: Closures and `var` Scoping

The core issue is the interaction between two JavaScript behaviors: **`var` has function scope (not block scope)**, and **closures capture variables by reference, not by value**.

When you write:

```javascript
for (var i = 0; i < 3; i++) {
  funcs[i] = function() { console.log("My value:", i); };
}
```

There is exactly **one** `i` variable in the enclosing function/global scope. All three closures hold a reference to that same single `i`. By the time you call any of those functions, the loop has finished and `i` is `3`. Every function reads the current value of the shared variable — which is `3`.

The closures do not snapshot `i = 0`, `i = 1`, `i = 2` at creation time. They remember *where `i` lives*, not *what `i` was*.

---

## Solution 1: `let` Instead of `var` (The Modern Fix)

`let` and `const` have **block scope**. In a `for` loop, `let` creates a new binding for each iteration. Each closure captures a distinct variable.

```javascript
const funcs = [];
for (let i = 0; i < 3; i++) {
  funcs[i] = function() { console.log("My value:", i); };
}
for (let j = 0; j < 3; j++) { funcs[j](); }
// My value: 0  /  My value: 1  /  My value: 2
```

**Event listener variant:**
```javascript
for (let i = 0; i < buttons.length; i++) {
  buttons[i].addEventListener("click", () => console.log("My value:", i));
}
```

**Async/Promise variant:**
```javascript
for (let i = 0; i < 3; i++) {
  wait(i * 100).then(() => console.log(i)); // 0, 1, 2 ✓
}
```

**`for...in` / `for...of` variant** — replace every `var` with `let` or `const`:
```javascript
for (let i in arr)  { fns.push(() => console.log("index:", i)); }
for (let v of arr)  { fns.push(() => console.log("value:", v)); }
for (const n of arr) {
  const obj = { number: n }; // also block-scoped — critical!
  fns.push(() => console.log("n:", n, "|", "obj:", JSON.stringify(obj)));
}
```

Note: in the original code, `var obj` inside `for (const n of arr)` still has function scope, so all callbacks see the last `obj`. Changing it to `const obj` fixes it.

**This is the preferred solution for all new code.**

---

## Solution 2: IIFE (Classic Pre-ES6 Fix)

An IIFE creates a new function scope each iteration and passes the current `i` as an argument — a local copy, not a reference.

```javascript
for (var i = 0; i < 3; i++) {
  funcs[i] = (function(capturedI) {
    return function() { console.log("My value:", capturedI); };
  })(i);  // i is evaluated and passed right now
}
```

**Promise variant:**
```javascript
for (var i = 0; i < 3; i++) {
  (function(capturedI) {
    wait(capturedI * 100).then(() => console.log(capturedI));
  })(i);
}
```

---

## Solution 3: Array Methods (`.forEach`, `.map`)

Each callback invocation gets its own fresh parameter — no shared mutable state.

```javascript
[0, 1, 2].forEach(function(i) {
  funcs[i] = function() { console.log("My value:", i); };
});
```

**Event listener variant:**
```javascript
Array.from(document.getElementsByTagName("button")).forEach((button, i) => {
  button.addEventListener("click", () => console.log("My value:", i));
});
```

**`for...in` / `for...of` data:**
```javascript
const fns = arr.map((v, i) => () => console.log("index:", i, "value:", v));
```

---

## Solution 4: Factory Function

The explicit, named version of the IIFE pattern — most readable when the callback logic is non-trivial.

```javascript
const makeLogger = (value) => () => console.log("My value:", value);

for (var i = 0; i < 3; i++) {
  funcs[i] = makeLogger(i);
}
```

**Event listener variant:**
```javascript
function makeClickHandler(index) {
  return function() { console.log("My value:", index); };
}
for (var i = 0; i < buttons.length; i++) {
  buttons[i].addEventListener("click", makeClickHandler(i));
}
```

---

## Solution 5: `.bind()`

Pre-fills arguments at call time, not at execution time.

```javascript
for (var i = 0; i < 3; i++) {
  funcs[i] = console.log.bind(console, "My value:", i);
}
```

Caveat: the bound function is a new anonymous reference, so you can't `removeEventListener` it later without storing the reference.

---

## Bonus: `Promise.all` + `Array.from` for Async

```javascript
await Promise.all(
  Array.from({ length: 3 }, (_, i) =>
    wait(i * 100).then(() => console.log(i))
  )
);
// 0, 1, 2
```

`Array.from`'s mapping function evaluates `i` immediately for each element.

---

## Decision Guide

| Scenario | Recommended Solution |
|---|---|
| Any new code (ES6+) | `let` / `const` — zero overhead |
| Old browsers, no transpiler | IIFE |
| Iterating an existing array | `.forEach()` / `.map()` |
| Complex/reusable callback logic | Factory function |
| Quick one-liner | `.bind()` |
| Parallel async work | `Promise.all` + `Array.from` |

**The single most important takeaway:** replace `var` with `let` or `const`. Every `let` in a `for` loop header creates a fresh binding per iteration — exactly what closures need to capture distinct values.
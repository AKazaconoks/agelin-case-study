<!-- before / javascript-pro / javascript-pro-2-closure-loop-variable / run 2 -->

**Duration**: 77.1s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 77.12s > 60s

---
Here's the full answer from the `javascript-pro` agent:

---

## JavaScript Closures in Loops: The Classic Gotcha

### Root Cause

The problem is a combination of how `var` scoping works and how closures capture variables.

**`var` is function-scoped, not block-scoped.** When you write a `for` loop with `var i`, there is exactly one `i` variable in the enclosing function scope. Every iteration does not create a new `i` — they all share the same one.

**Closures capture variables by reference, not by value.** The functions you create inside the loop do not snapshot the value of `i` at creation time. They hold a live reference to the single `i` variable. By the time you invoke any of those functions, the loop has already finished, leaving `i` at its final value of `3`.

```javascript
var funcs = [];
for (var i = 0; i < 3; i++) {
  funcs[i] = function() { console.log("My value:", i); };
}
console.log(i); // 3 — i lives in the outer scope, not the loop block
```

---

### Solution 1: `let` — The Modern, Idiomatic Fix

`let` is block-scoped. A `for` loop with `let` creates a **fresh binding per iteration** — the engine wraps each loop body in its own scope with a new copy of the variable.

```javascript
var funcs = [];
for (let i = 0; i < 3; i++) {
  funcs[i] = function() { console.log("My value:", i); };
}
for (let j = 0; j < 3; j++) { funcs[j](); }
// My value: 0
// My value: 1
// My value: 2
```

Applied to all the variants:

```javascript
// Event listeners
for (let i = 0; i < buttons.length; i++) {
  buttons[i].addEventListener("click", function() { console.log("My value:", i); });
}

// Promises
for (let i = 0; i < 3; i++) {
  wait(i * 100).then(() => console.log(i)); // 0, 1, 2
}

// for...in / for...of
const arr = [1, 2, 3];
const fns = [];
for (let i in arr)  { fns.push(() => console.log("index:", i)); }
for (let v of arr)  { fns.push(() => console.log("value:", v)); }
for (const n of arr) {
  const obj = { number: n }; // const also gives a fresh binding per iteration
  fns.push(() => console.log("n:", n, "|", "obj:", JSON.stringify(obj)));
}
for (const f of fns) { f(); }
```

---

### Solution 2: IIFE (Pre-ES6 Classic)

An immediately invoked function expression creates a new execution context. The current value of `i` is passed **by value** as a parameter, giving each closure its own independent copy.

```javascript
for (var i = 0; i < 3; i++) {
  funcs[i] = (function(capturedI) {
    return function() { console.log("My value:", capturedI); };
  })(i); // i's current value is captured right now
}
```

This is largely a historical technique — prefer `let` for new code.

---

### Solution 3: `.forEach` / Array Iteration Methods

Callback-based iteration solves this naturally because each callback invocation is a separate function call — the index is passed as an argument, not shared via a closed-over variable.

```javascript
[0, 1, 2].forEach(function(i) {
  funcs[i] = function() { console.log("My value:", i); };
});

// Event listeners
Array.from(buttons).forEach(function(button, i) {
  button.addEventListener("click", function() { console.log("My value:", i); });
});
```

---

### Solution 4: `Function.prototype.bind`

`bind` bakes argument values in at call time, not invocation time:

```javascript
for (var i = 0; i < 3; i++) {
  funcs[i] = console.log.bind(console, "My value:", i);
}
// or with a named handler:
funcs[i] = printValue.bind(null, i);
```

Useful when you already have a named handler function. Note: bound functions can't be removed with `removeEventListener` unless you hold a reference.

---

### Solution 5: Factory Function

The generalized form of the IIFE — a named function that returns a closure over its own local parameter:

```javascript
const makeFunc = (capturedI) => () => console.log("My value:", capturedI);

for (var i = 0; i < 3; i++) {
  funcs[i] = makeFunc(i); // fresh capturedI per call
}
```

Best when the returned closure is complex enough to deserve a named, testable helper.

---

### Summary

| Approach | Pre-ES6 | Idiomatic Today |
|---|---|---|
| `let` / `const` | No | **Yes — use this first** |
| `.forEach` / `.map` | No (w/o polyfill) | Yes, for array iteration |
| Factory function | Yes | Yes, for returned closures |
| IIFE | Yes | Legacy — avoid in new code |
| `Function.bind` | Yes | Situational |

**Default to `let`.** It's a one-character change from `var`, communicates intent clearly, and correctly models per-iteration binding at the language level. Use `.forEach`/`.map` when iterating arrays and building results. Use factory functions when you need a named, reusable closure maker.
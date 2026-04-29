<!-- before / javascript-pro / javascript-pro-2-closure-loop-variable / run 3 -->

**Duration**: 61.6s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 61.63s > 60s

---
## Why JavaScript Closures in Loops Capture the Wrong Value

This is one of the most frequently misunderstood behaviors in JavaScript. Let me walk through the root cause and every practical fix.

---

## Root Cause: `var` is Function-Scoped, Not Block-Scoped

When you declare `var i` in a `for` loop, JavaScript hoists it to the enclosing function scope (or global scope). There is exactly **one** `i` variable shared across all iterations. Every function you create in the loop closes over a reference to that same single `i` — not a snapshot of its value at the time the function was created.

By the time the second loop runs, the first loop has fully completed. `i` is now `3`. Every function looks up `i`, finds `3`, and prints it.

```javascript
// This is what the engine actually sees after hoisting:
var i; // one shared variable, hoisted to function/global scope
var funcs = [];

for (i = 0; i < 3; i++) {
  funcs[i] = function() {
    console.log("My value:", i); // reference to `i`, not a copy
  };
}
// i === 3 here — the loop ran it to 3 before stopping

for (var j = 0; j < 3; j++) {
  funcs[j](); // all three look up the same `i`, which is 3
}
```

The key insight: **closures capture variables (live references), not values (snapshots)**. Fixing the problem means ensuring each iteration gets its own independent variable binding.

---

## Solution 1: `let` — The Modern, Preferred Fix

`let` (ES2015+) is block-scoped. In a `for` loop, the spec guarantees a **fresh, independent binding** is created per iteration.

```javascript
const funcs = [];

for (let i = 0; i < 3; i++) {
  funcs[i] = function() {
    console.log("My value:", i);
  };
}

for (let j = 0; j < 3; j++) {
  funcs[j]();
}
// My value: 0
// My value: 1
// My value: 2
```

**Use `let` by default.** There is no reason to reach for any other fix in modern JavaScript.

---

## Solution 2: IIFE — The Classic ES5 Fix

Before `let` existed, the standard pattern was an **Immediately Invoked Function Expression** to create a new scope on each iteration. Passing `i` as an argument creates a local copy.

```javascript
var funcs = [];

for (var i = 0; i < 3; i++) {
  funcs[i] = (function(capturedI) {
    return function() {
      console.log("My value:", capturedI);
    };
  })(i); // `i` is passed by value here
}
```

The returned inner function closes over the local parameter `capturedI`, not the shared outer `i`.

---

## Solution 3: `Array.prototype.forEach` / Array Methods

Array iteration methods pass the index as a callback parameter — a distinct local variable per invocation.

```javascript
const funcs = [0, 1, 2].map(i => () => console.log("My value:", i));
funcs.forEach(f => f());
// My value: 0
// My value: 1
// My value: 2
```

---

## Solution 4: `Function.prototype.bind`

`bind` pre-fills arguments by value at creation time, sidestepping the closure entirely.

```javascript
function printValue(value) {
  console.log("My value:", value);
}

for (var i = 0; i < 3; i++) {
  funcs[i] = printValue.bind(null, i);
}
```

---

## Why This Applies to Async Code Too

The callback executes *after* the loop completes — it looks up `i` at that later moment, not when it was created.

**Broken:**
```javascript
for (var i = 0; i < 3; i++) {
  wait(i * 100).then(() => console.log(i)); // all log 3
}
```

**Fixed:**
```javascript
for (let i = 0; i < 3; i++) {
  wait(i * 100).then(() => console.log(i)); // logs 0, 1, 2
}
```

Same for event listeners — the handler runs on click, long after the loop finished. `let` fixes it identically.

---

## Decision Guide

| Scenario | Fix |
|---|---|
| Modern codebase (ES2015+) | `let` in the `for` loop |
| Iterating an array | `forEach` / `map` callback |
| Must target ES5 | IIFE |
| Pre-binding a function | `Function.prototype.bind` |
| Async (Promises, event listeners) | `let` (same rule) |
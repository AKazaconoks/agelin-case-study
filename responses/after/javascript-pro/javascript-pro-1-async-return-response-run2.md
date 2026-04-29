<!-- after / javascript-pro / javascript-pro-1-async-return-response / run 2 -->

**Duration**: 70.6s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 70.63s > 60s

---
Here is the full answer from the `javascript-pro` agent:

---

## Why async operations always return `undefined` — and how to fix it

---

### 1. Why this happens: the event loop model

JavaScript runs on a single thread. The runtime processes code through two structures:

- **The call stack** — where synchronous code executes, frame by frame.
- **The task queue (and microtask queue)** — where callbacks/promise continuations wait until the stack is empty.

When you call `$.ajax(...)` or `fs.readFile(...)`, the runtime hands the work off to a browser API or OS kernel, registers your callback, and **immediately moves on**. Your `return result` line executes before the network or disk has even started, let alone finished. The callback runs later, in a separate tick.

A timeline for the broken `foo()`:

```
[call stack]          [background / I/O]
foo() starts
  $.ajax() called  →  HTTP request dispatched (background)
  return result    ←  result is still undefined
foo() exits

... later, in a new tick ...
  success callback runs  →  result = response (nobody reads this)
```

The value is set **after** the function has already returned. You cannot retrieve a future value synchronously — you have to carry the asynchronous context forward.

---

### 2. Solution A — Callbacks

Instead of returning a value, accept a callback that receives the value when it is ready.

```js
function readFileAsync(filePath, callback) {
    const fs = require('fs');

    fs.readFile(filePath, 'utf8', function (err, data) {
        if (err) {
            callback(err, undefined);
            return;
        }
        callback(null, data);
    });
}

// Caller
readFileAsync('/etc/hostname', function (err, contents) {
    if (err) {
        console.error('Read failed:', err.message);
        return;
    }
    console.log('File contents:', contents);
});
```

The rule: **never try to `return` an async value — thread it through the callback instead.** The async context propagates outward to every caller.

---

### 3. Solution B — Promises with `.then()`

A `Promise` is an object representing a value that will exist in the future. Instead of registering a callback directly, you chain `.then()` and `.catch()` handlers.

```js
function fetchJSON(url) {
    return fetch(url).then(function (response) {
        if (!response.ok) {
            throw new Error('HTTP ' + response.status + ': ' + url);
        }
        return response.json(); // also a Promise — .then() unwraps it automatically
    });
    // No local `result` variable. The Promise IS the container for the future value.
}

// Caller
fetchJSON('https://jsonplaceholder.typicode.com/todos/1')
    .then(function (todo) {
        console.log('Title:', todo.title);
    })
    .catch(function (err) {
        console.error('Fetch failed:', err.message);
    });
```

The critical insight: **`return fetch(...).then(...)` returns the Promise itself**, not the resolved value. Any code that needs the value must live inside a `.then()` handler.

---

### 4. Solution C — `async`/`await` (preferred)

`async`/`await` is syntactic sugar over Promises. An `async` function always returns a Promise. `await` suspends that function's execution until the awaited Promise settles — without blocking the thread.

```js
async function fetchJSON(url) {
    const response = await fetch(url);

    if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${url}`);
    }

    return response.json();
}

// Top-level await (ESM / Node 14.8+)
try {
    const todo = await fetchJSON('https://jsonplaceholder.typicode.com/todos/1');
    console.log('Title:', todo.title);
} catch (err) {
    console.error('Fetch failed:', err.message);
}
```

In CommonJS (no top-level `await`), wrap in an `async` function:

```js
async function main() {
    try {
        const todo = await fetchJSON('https://jsonplaceholder.typicode.com/todos/1');
        console.log('Title:', todo.title);
    } catch (err) {
        console.error('Fetch failed:', err.message);
    }
}

main();
```

---

### 5. Parallel async operations

Do **not** `await` in a loop — that forces serial execution. Use `Promise.allSettled` (collect all results) or `Promise.all` (fail-fast):

```js
async function fetchAll(urls) {
    const settled = await Promise.allSettled(
        urls.map(async (url) => {
            const r = await fetch(url);
            if (!r.ok) throw new Error(`HTTP ${r.status}: ${url}`);
            return r.json();
        })
    );

    return settled.map((result, i) =>
        result.status === 'fulfilled'
            ? { url: urls[i], ok: true, data: result.value }
            : { url: urls[i], ok: false, error: result.reason }
    );
}
```

---

### 6. The anti-pattern, annotated

```js
// DO NOT DO THIS
async function brokenFoo() {
    let result;
    fetch(url).then(response => {
        result = response; // fires later, in microtask queue
    });
    return result; // executes NOW — result is still undefined
}

// DO THIS
async function correctFoo() {
    const result = await fetch(url); // suspends here, resumes when settled
    return result;
}
```

Mixing `await` with floating `.then()` chains that write to outer variables is the most common source of this confusion.

---

### 7. Which approach to prefer in modern JS

| Pattern | Use when |
|---|---|
| `async`/`await` | Default for all new code. Reads linearly, `try`/`catch` for errors, composable. |
| `Promise.all` / `Promise.allSettled` | Multiple independent operations that can run in parallel. |
| `.then()` chains | Functional pipelines or library code needing non-`async` call sites. |
| Callbacks | Only when interfacing with legacy APIs — wrap with `util.promisify` immediately. |

```js
// Wrapping a legacy callback API
const { promisify } = require('util');
const fs = require('fs');
const readFile = promisify(fs.readFile);

async function getConfig(path) {
    const raw = await readFile(path, 'utf8');
    return JSON.parse(raw);
}
```

---

**Mental model summary**: an async operation is a *time gap*. Synchronous `return` statements cannot bridge that gap. Promises and `async`/`await` give you a structured way to express "do this *after* the gap closes." Pick `async`/`await` by default; reach for `Promise.all`/`allSettled` when you need concurrency.
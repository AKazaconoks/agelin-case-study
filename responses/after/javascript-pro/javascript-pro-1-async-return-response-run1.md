<!-- after / javascript-pro / javascript-pro-1-async-return-response / run 1 -->

**Duration**: 56.8s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the full answer from the `javascript-pro` agent:

---

## Why async functions return `undefined`

JavaScript runs on a single thread with an **event loop**. When you call `$.ajax(...)`, `fs.readFile(...)`, or `fetch(...)`, the runtime hands the work off to an external system (network stack, OS, etc.) and **immediately moves on to the next line**. By the time `return result` executes, the callback hasn't fired yet — `result` is still `undefined`.

```
CALL STACK                  EVENT QUEUE
-----------                 -----------
foo() starts
  $.ajax() called --------> [request dispatched to network]
  return result             (result is still undefined here)
foo() ends
                            ... time passes ...
                            [network response arrives]
                            success callback fires
                              result = response  ← too late, foo() already returned
```

The fix is not to fight this — it is to **work within the async model**.

---

## Pattern 1 — Callback

Pass a function into `foo` that receives the result when it's ready.

```js
/**
 * @param {string} url
 * @param {function(Error|null, unknown): void} callback
 */
function foo(url, callback) {
    $.ajax({
        url,
        success(response) {
            callback(null, response);   // node-style: error first, value second
        },
        error(err) {
            callback(new Error(`Request failed: ${err.statusText}`), null);
        },
    });
}

// Usage:
foo('/api/data', (err, result) => {
    if (err) { console.error(err); return; }
    console.log(result);    // ← result is available HERE, not outside
});
```

---

## Pattern 2 — Promises / `.then()` chaining

A `Promise` is a first-class value representing a *future* result. Return the promise so callers can chain further.

```js
/**
 * @param {string} url
 * @returns {Promise<unknown>}
 */
function foo(url) {
    return fetch(url)
        .then((response) => {
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            return response.json();
        });
}

// Usage — keep everything inside the chain:
foo('/api/data')
    .then((result) => { console.log(result); })
    .catch((err)   => { console.error(err); });
```

**Critical rule:** a value only exists *inside* `.then()`, never outside it.

---

## Pattern 3 — `async` / `await` (preferred)

`async`/`await` is syntactic sugar over Promises. It lets async code *read* like synchronous code, with `try/catch` for errors.

```js
async function foo(url) {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return response.json();
}

async function main() {
    try {
        const result = await foo('/api/data');
        console.log(result);    // ← looks synchronous, IS asynchronous
    } catch (err) {
        console.error('Fetch failed:', err);
    }
}
main();
```

**Node.js `fs` equivalent** using the built-in promise API (Node 10+):

```js
import { readFile } from 'node:fs/promises';

async function foo(filePath) {
    return readFile(filePath, 'utf8');
}
```

---

## Pattern 4 — Concurrent calls with `Promise.all`

When you have multiple independent async operations, run them **in parallel**:

```js
async function fetchAll(urls) {
    const responses = await Promise.all(urls.map((url) => fetch(url)));
    return Promise.all(responses.map((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}: ${r.url}`);
        return r.json();
    }));
}
```

---

## What NOT to do

**1 — Synchronous XHR (deprecated, blocks the UI thread)**
```js
// DO NOT DO THIS — freezes the browser, deprecated
xhr.open('GET', url, false);
```

**2 — Busy-waiting with `setTimeout` — a race condition**
```js
// DO NOT DO THIS — the timeout may fire before the request finishes
setTimeout(() => { console.log(result); }, 1000);
```

**3 — Returning from inside a callback (does nothing)**
```js
// This return goes to jQuery's internals, not to foo's caller
$.ajax({ success(response) { return response; } }); // ← discarded
```

---

## Decision guide

| Situation | Pattern |
|---|---|
| Wrapping an old callback-only API | Callback or wrap in `new Promise(...)` |
| Composing multiple async steps | `async`/`await` with `try/catch` |
| Multiple independent requests at once | `Promise.all` / `Promise.allSettled` |
| Exposing a utility function to callers | Return a `Promise` (make the function `async`) |

**The golden rule:** any function that depends on an async result must itself be async (or accept a callback). You cannot synchronously extract a value from an asynchronous operation — you have to propagate the async nature up the call stack until you reach an entry point (an event handler, `main()`, a route handler, etc.) where you handle the final value or error.
<!-- before / node-specialist / so-37576685-async-await-foreach / run 2 -->

**Duration**: 41.2s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the node-specialist's answer:

---

## The Problem

`forEach` does not know anything about Promises. When you pass an `async` function to `forEach`, it invokes that function but immediately **discards the returned Promise**. `forEach` was designed for synchronous callbacks and has no mechanism to await each iteration.

The practical consequence: `printFiles` returns before any of the files have actually been read. All `fs.readFile` calls are fired off and left running unattended in the background. Any error thrown inside the callback becomes an **unhandled Promise rejection**, and the caller of `printFiles()` can never know when (or whether) all files have been printed.

```js
// What forEach actually does internally (simplified):
Array.prototype.forEach = function (callback) {
  for (let i = 0; i < this.length; i++) {
    callback(this[i], i, this); // return value is thrown away
  }
  // returns undefined — no Promise, no awaiting
};
```

---

## Solution 1: Sequential — `for...of`

Use this when files must be processed one at a time, in order, or when each step depends on the previous one.

```js
async function printFiles() {
  const files = await getFilePaths();

  for (const file of files) {
    const contents = await fs.readFile(file, 'utf8');
    console.log(contents);
  }
}
```

`await` inside `for...of` works correctly because it suspends the *containing* `async` function at each iteration. The function won't return until every file is done, and errors propagate correctly to the caller.

**Trade-off:** Each file waits for the previous one to finish (20 files × 50 ms = ~1000 ms total).

---

## Solution 2: Concurrent — `Promise.all` + `map`

Use this when the operations are independent and you want maximum speed. `map` (unlike `forEach`) preserves the returned Promise from each callback, giving `Promise.all` an array of Promises to wait on.

```js
async function printFiles() {
  const files = await getFilePaths();

  await Promise.all(
    files.map(async (file) => {
      const contents = await fs.readFile(file, 'utf8');
      console.log(contents);
    })
  );
}
```

All reads fire simultaneously. `await Promise.all(...)` correctly suspends `printFiles` until every read is done, and any rejection surfaces as a thrown error. (20 files × 50 ms = ~50 ms total.)

**Note on ordering:** Because reads finish in non-deterministic order, `console.log` calls may appear out of sequence. If order matters, collect all contents first, then log:

```js
const contents = await Promise.all(files.map(f => fs.readFile(f, 'utf8')));
contents.forEach(c => console.log(c));
```

---

## Solution 3: Concurrent with controlled parallelism

If you need to cap simultaneous operations (rate limits, DB connection pools, large file lists), use `p-limit`:

```js
import pLimit from 'p-limit';

async function printFiles() {
  const files = await getFilePaths();
  const limit = pLimit(5); // at most 5 concurrent reads

  await Promise.all(
    files.map(file =>
      limit(async () => {
        const contents = await fs.readFile(file, 'utf8');
        console.log(contents);
      })
    )
  );
}
```

---

## Decision guide

| Scenario | Use |
|---|---|
| Order matters, or each step depends on the previous | `for...of` (sequential) |
| Operations are independent, speed matters | `Promise.all` + `map` |
| Concurrent but need to cap parallelism | `Promise.all` + `map` + `p-limit` |
| You reach for `forEach` | Stop — use one of the above |

---

**The mental model:** If you need a loop to respect `await`, the loop construct itself must be `await`-aware. `for...of`, `for`, and `while` all pause at `await` because they operate inside the `async` function's own execution context. `forEach`, `filter`, `reduce`, and similar array methods run their callbacks as *independent invocations* and never wait for any Promise the callback returns.
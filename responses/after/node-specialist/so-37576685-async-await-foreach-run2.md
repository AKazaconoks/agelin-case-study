<!-- after / node-specialist / so-37576685-async-await-foreach / run 2 -->

**Duration**: 62.6s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 62.64s > 60s

---
Here is the expert answer from the node-specialist:

---

## The problem with `async`/`await` inside `forEach`

Yes, there is a real bug here. The code *appears* to work, but `printFiles` returns (and resolves) **before any file has been read**. Here's why.

### What `forEach` actually does

`Array.prototype.forEach` calls its callback and **discards the return value**. When your callback is `async`, it returns a `Promise` — and `forEach` throws that Promise away. The caller never knows the async work existed.

```js
for (let i = 0; i < files.length; i++) {
  const returnValue = callback(files[i], i, files); // Promise<void> — discarded
}
// forEach returns undefined immediately, right here
```

So `printFiles` resolves the moment `forEach` returns — synchronously after *scheduling* the reads, not after *completing* them. Errors thrown inside the callbacks become **unhandled rejections**.

You can observe the bug directly:

```js
async function printFiles() {
  const files = await getFilePaths();

  files.forEach(async (file) => {
    const contents = await fs.readFile(file, 'utf8');
    console.log(contents);
  });

  console.log('done'); // runs BEFORE any readFile completes
}
```

Output:
```
done          ← arrives first
<contents>    ← arrive later, after the event loop turns
<contents>
```

---

## Fix 1 — Sequential execution with `for...of`

`await` inside `for...of` suspends the *enclosing* async function, so each file is fully read before the next iteration begins.

```js
import fs from 'fs/promises'; // Node built-in; no extra dep needed

async function printFiles() {
  const files = await getFilePaths();

  for (const file of files) {
    const contents = await fs.readFile(file, 'utf8');
    console.log(contents);
  }

  console.log('done'); // guaranteed to run AFTER all files are printed
}
```

**Characteristics:**
- Files are read one at a time, in order.
- Output is guaranteed to appear in the same order as `files`.
- Errors propagate naturally — the loop stops on rejection.
- Total time ≈ sum of all read times.

---

## Fix 2 — Concurrent execution with `Promise.all` + `map`

Kick all reads off at once and wait for all of them together.

```js
import fs from 'fs/promises';

async function printFiles() {
  const files = await getFilePaths();

  const contents = await Promise.all(
    files.map((file) => fs.readFile(file, 'utf8'))
  );

  // contents is ordered to match files — no race on output
  for (const content of contents) {
    console.log(content);
  }
}
```

**Characteristics:**
- Maximum I/O concurrency — all reads start before any `await` suspends.
- `Promise.all` preserves the original order of results.
- Fail-fast: if **any** file fails, `Promise.all` rejects immediately.
- Total time ≈ slowest single file.

---

## Fix 3 — Concurrent with `Promise.allSettled` (tolerate partial failures)

```js
import fs from 'fs/promises';

async function printFiles() {
  const files = await getFilePaths();

  const results = await Promise.allSettled(
    files.map((file) => fs.readFile(file, 'utf8'))
  );

  for (const [i, result] of results.entries()) {
    if (result.status === 'fulfilled') {
      console.log(result.value);
    } else {
      console.error(`Failed to read ${files[i]}:`, result.reason);
    }
  }
}
```

---

## Choosing sequential vs concurrent

| Scenario | Use |
|---|---|
| Each iteration depends on the previous result | `for...of` with `await` |
| Order of side-effects must be guaranteed | `for...of` with `await` |
| Rate-limiting or back-pressure required | `for...of` (or `p-limit`) |
| All iterations are independent | `Promise.all` + `map` |
| Need all results despite partial failures | `Promise.allSettled` + `map` |

---

## Other `Array` methods with the same trap

`forEach` isn't the only offender — these all discard Promise return values:

```js
files.filter(async (f) => { ... }); // always returns every element — async fn returns a truthy Promise
files.find(async (f) => { ... });   // always returns files[0]
files.reduce(async (acc, f) => { ... }); // acc is a Promise, not the resolved value
```

The `filter` case is especially insidious:

```js
// WRONG — every element passes because Promise is truthy
const readable = files.filter(async (file) => await isReadable(file));

// CORRECT
const readableFlags = await Promise.all(files.map((f) => isReadable(f)));
const readable = files.filter((_, i) => readableFlags[i]);
```

---

**Summary:** `forEach` ignores the Promise your `async` callback returns, so the outer function resolves before the async work finishes and errors disappear silently. Use `for...of` for sequential/ordered execution with natural error propagation, or `Promise.all` + `map` for maximum I/O concurrency. Never use `forEach`, `filter`, `find`, or `reduce` with `async` callbacks unless you explicitly intend "fire and forget" semantics.
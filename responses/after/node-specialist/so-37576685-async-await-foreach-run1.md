<!-- after / node-specialist / so-37576685-async-await-foreach / run 1 -->

**Duration**: 61.4s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 61.35s > 60s

---
Here is the full answer from the node-specialist agent:

---

## The problem: `forEach` silently discards Promises

`Array.prototype.forEach`'s internal spec is effectively:

```js
for (let i = 0; i < array.length; i++) {
  callback(array[i], i, array); // return value is thrown away
}
```

When you pass an `async` callback, it returns a Promise — and `forEach` throws it away. There is nowhere for it to go:

```js
// Demonstrates the silent-discard problem
async function printFiles() {
  const files = await getFilePaths();

  files.forEach(async (file) => {
    const contents = await fs.readFile(file, 'utf8');
    console.log(contents);
  });

  // This line runs BEFORE any file has been read.
  // forEach returned undefined; it never awaited anything.
}
```

Any rejection becomes an **unhandled rejection** — a warning today, a crash in future Node.js versions (with `--unhandled-rejections=throw`).

---

## Fix 1: Sequential — `for...of`

Use when **order matters** or when a downstream resource can't handle concurrency (rate-limited APIs, serial DB writes, etc.):

```js
async function printFiles() {
  const files = await getFilePaths();

  for (const file of files) {
    const contents = await fs.readFile(file, 'utf8');
    console.log(contents);
  }
}
```

The `await` inside `for...of` correctly suspends the enclosing `async` function. Errors propagate normally. Total time = sum of each read's latency.

---

## Fix 2: Parallel — `Promise.all` + `map`

Use when **order doesn't matter** and operations are independent. Total time ≈ slowest single read:

```js
async function printFiles() {
  const files = await getFilePaths();

  const contents = await Promise.all(
    files.map((file) => fs.readFile(file, 'utf8'))
  );

  contents.forEach((content) => console.log(content));
}
```

Unlike `forEach`, `map` does **not** discard return values — it returns `Promise[]`, which is exactly what `Promise.all` expects. Use `Promise.allSettled` instead if you need every result regardless of individual failures.

---

## Fix 3: Parallel with a concurrency limit

Launching hundreds of concurrent reads can exhaust file descriptors or overwhelm a remote service. For large arrays or shared resources, cap concurrency:

```js
import pLimit from 'p-limit'; // npm i p-limit
import { readFile } from 'node:fs/promises';

async function printFiles() {
  const files = await getFilePaths();
  const limit = pLimit(5); // at most 5 concurrent reads

  const allContents = await Promise.all(
    files.map((file) => limit(() => readFile(file, 'utf8')))
  );

  allContents.forEach((contents) => console.log(contents));
}
```

---

## Fix 4: Streams for large files

If the files themselves are large, `readFile` loads each one entirely into memory. Use `stream.pipeline` instead:

```js
import { createReadStream } from 'node:fs';
import { pipeline } from 'node:stream/promises';

async function processFiles() {
  const files = await getFilePaths();

  for (const file of files) {
    // pipeline() propagates errors and closes all streams on failure
    await pipeline(
      createReadStream(file),
      someTransformStream,
      createWriteStream(`${file}.out`)
    );
  }
}
```

---

## Decision guide

| Situation | Pattern |
|---|---|
| Order matters, low volume | `for...of` with `await` |
| Order doesn't matter, small/independent array | `Promise.all` + `map` |
| Large array or shared/limited resource | `p-limit` + `Promise.all` |
| Large files, memory is a concern | `stream.pipeline()` |
| Need every result even on partial failure | `Promise.allSettled` + `map` |

---

**The rule of thumb:** any time you reach for `forEach` with an `async` callback, replace it with `for...of` (sequential) or `Promise.all` + `map` (parallel).
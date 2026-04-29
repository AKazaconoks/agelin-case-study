<!-- before / node-specialist / so-37576685-async-await-foreach / run 3 -->

**Duration**: 44.6s
**Strict pass**: false
**Timed out**: false
**Failure reason**: assertion failed

---
Here's the node-specialist's answer:

---

## The Core Problem

`Array.prototype.forEach` was designed for synchronous iteration. It calls the callback and completely **ignores the return value**. When you mark that callback `async`, it implicitly returns a Promise — but `forEach` throws that Promise away without awaiting it.

The result: `printFiles` returns (and resolves) *before any file has been read*. Any caller that does `await printFiles()` will think the work is done when it is not.

```js
// What forEach effectively does internally:
for (let i = 0; i < files.length; i++) {
  const result = callback(files[i], i, files); // result is a Promise
  // result is silently discarded — nothing awaits it
}
```

**Why it "appears to work":** The async callbacks do eventually execute because the microtask queue still processes them. In a simple script that just logs to stdout, you'll usually see output. But:

- Any error thrown inside the callback becomes an **unhandled Promise rejection** (may crash or silently swallow it depending on Node.js version).
- Any code after the `forEach` call runs **before** the files are read.
- The outer `async` function resolves immediately with `undefined`.

```js
files.forEach(async (file) => { ... });
console.log('Done'); // prints BEFORE any file is actually read
```

---

## Fix 1: Sequential — `for...of`

```js
async function printFiles() {
  const files = await getFilePaths();

  for (const file of files) {
    const contents = await fs.readFile(file, 'utf8');
    console.log(contents);
  }
}
```

The `await` is in the same async scope as the outer function, so the loop genuinely pauses on each iteration. Use this when order matters or iterations depend on each other.

---

## Fix 2: Parallel — `Promise.all` + `.map`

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

`.map` *collects* the Promises (instead of discarding them like `forEach`), and `Promise.all` awaits all of them. All I/O fires concurrently. Note: output order is non-deterministic. If you need ordered output with parallel I/O, collect results first:

```js
const contents = await Promise.all(files.map((f) => fs.readFile(f, 'utf8')));
contents.forEach((c) => console.log(c));
```

---

## Fix 3: Parallel with Bounded Concurrency

`Promise.all` launches everything at once — problematic with large arrays (exhausted file descriptors, rate limits). Use `p-limit`:

```js
import pLimit from 'p-limit';
const limit = pLimit(5); // max 5 concurrent

await Promise.all(
  files.map((file) =>
    limit(async () => {
      const contents = await fs.readFile(file, 'utf8');
      console.log(contents);
    })
  )
);
```

---

## Error Handling

If you want to process all files even when some fail, use `Promise.allSettled`:

```js
const results = await Promise.allSettled(files.map((f) => fs.readFile(f, 'utf8')));
for (const result of results) {
  if (result.status === 'fulfilled') console.log(result.value);
  else console.error('Failed:', result.reason);
}
```

---

## Summary

| Need | Solution |
|---|---|
| Sequential, ordered | `for...of` with `await` |
| Parallel, all at once | `Promise.all` + `.map` |
| Parallel, bounded concurrency | `p-limit` + `Promise.all` + `.map` |
| Parallel, tolerate partial failures | `Promise.allSettled` + `.map` |

**Never use `forEach` with `async`/`await`.** The rule: if you need to `await` inside iteration, use `for...of` (sequential) or `Promise.all` + `.map` (parallel). Both give you proper error propagation and guarantee the outer async function doesn't resolve prematurely.
<!-- after / node-specialist / so-37576685-async-await-foreach / run 3 -->

**Duration**: 69.6s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 69.60s > 60s

---
Here is the node-specialist's answer:

---

## The core bug: `forEach` discards every Promise you give it

`Array.prototype.forEach` was designed for synchronous callbacks. Its internal implementation looks roughly like:

```js
for (let i = 0; i < array.length; i++) {
  callback(array[i], i, array); // return value is thrown away
}
```

When you pass an `async` callback, that callback returns a `Promise`. `forEach` silently discards that Promise — it neither awaits it nor stores it. The result is that `printFiles` returns (and resolves) **before any of the file reads have completed**. You get no error, the code "works" in the sense that it doesn't throw, but you have floating, untracked Promises running independently of any control flow.

Concretely:

```js
// THIS IS BROKEN
files.forEach(async (file) => {
  const contents = await fs.readFile(file, 'utf8')
  console.log(contents)
})
// execution reaches here immediately, before any file has been read
// any error thrown inside the callback becomes an unhandled rejection
```

---

## Fix 1 — Sequential execution with `for...of`

The cleanest, most readable fix. Each file is fully read before the next iteration starts.

```js
import fs from 'fs/promises'

async function printFiles() {
  const files = await getFilePaths()

  for (const file of files) {
    const contents = await fs.readFile(file, 'utf8')
    console.log(contents)
  }
}

printFiles().catch(console.error)
```

**Why `for...of` works**: the `await` sits directly inside the `async function` body, so the Promise is properly awaited before the loop advances. Errors propagate naturally to the caller.

**Caveat**: total time is the sum of all individual read times. Fine when order matters; bad for large arrays of independent I/O.

---

## Fix 2 — Concurrent execution with `Promise.all`

Launch all reads at the same time and wait for all of them to settle.

```js
import fs from 'fs/promises'

async function printFiles() {
  const files = await getFilePaths()

  const contents = await Promise.all(
    files.map((file) => fs.readFile(file, 'utf8'))
  )

  contents.forEach((content) => console.log(content))
}
```

**Why `map` works here but `forEach` does not**: `Array.prototype.map` returns a new array containing every return value — including Promises. `Promise.all` then awaits all of them. `forEach` returns `undefined` unconditionally, so you have nowhere to collect the Promises.

**Caveat — `Promise.all` is fail-fast**: if *any* single read rejects, the entire `Promise.all` rejects immediately. Use `Promise.allSettled` if partial success matters.

**Caveat — back-pressure**: if `files` has tens of thousands of entries you will open that many file descriptors simultaneously and likely hit the OS limit.

---

## Fix 3 — Concurrent but error-tolerant with `Promise.allSettled`

```js
import fs from 'fs/promises'

async function printFiles() {
  const files = await getFilePaths()

  const results = await Promise.allSettled(
    files.map((file) => fs.readFile(file, 'utf8'))
  )

  for (const [index, result] of results.entries()) {
    if (result.status === 'fulfilled') {
      console.log(`${files[index]}:\n${result.value}`)
    } else {
      console.error(`Failed to read ${files[index]}: ${result.reason.message}`)
    }
  }
}
```

`Promise.allSettled` always waits for every Promise to settle regardless of failures. Each element is either `{ status: 'fulfilled', value }` or `{ status: 'rejected', reason }`.

---

## Fix 4 — Concurrent with a concurrency limit (back-pressure)

When the array is large, open at most N operations at once:

```js
import fs from 'fs/promises'

async function mapWithConcurrency(items, concurrency, task) {
  const results = []
  let index = 0

  async function worker() {
    while (index < items.length) {
      const current = index++
      results[current] = await task(items[current], current)
    }
  }

  await Promise.all(
    Array.from({ length: Math.min(concurrency, items.length) }, worker)
  )

  return results
}

async function printFiles() {
  const files = await getFilePaths()

  const contents = await mapWithConcurrency(files, 5, (file) =>
    fs.readFile(file, 'utf8')
  )

  contents.forEach((content) => console.log(content))
}
```

The worker pool pattern: `concurrency` async workers all drain the same shared index counter. No slot is ever idle while work remains, and you never exceed the concurrency limit.

---

## Decision guide

| Goal | Approach |
|---|---|
| Order guaranteed, simplest code | `for...of` with `await` inside |
| Maximum speed, array is small | `Promise.all` + `map` |
| Maximum speed, tolerate partial failures | `Promise.allSettled` + `map` |
| Maximum speed, array is large | concurrency-limited worker pool |
| Source is a stream or async generator | `for await...of` |
| **Never use** | `forEach` with `async` callback |

---

## Key takeaways

- `forEach` discards the returned Promise unconditionally — this is the specified behavior, not a bug you can work around.
- `map` is the correct pairing for `Promise.all` because `map` collects return values; `forEach` does not.
- Unhandled rejections from discarded Promises become `unhandledRejection` events. In Node 15+ this crashes the process; in earlier versions it is a silent failure.
- Always attach `.catch(console.error)` at the call site of your top-level `async` function.
- `fs-promise` (used in the question) is an abandoned package; prefer the built-in `fs/promises` (`node:fs/promises` in ESM).
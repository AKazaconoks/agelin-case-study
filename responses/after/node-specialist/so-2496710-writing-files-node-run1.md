<!-- after / node-specialist / so-2496710-writing-files-node / run 1 -->

**Duration**: 55.6s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the node-specialist's comprehensive answer:

---

## Writing Files in Node.js — Complete Guide

Node's built-in `node:fs` module covers every file-writing use-case without any third-party dependency.

---

### 1. One-shot write (promise-based) — recommended default

```js
// write-promise.mjs
import { writeFile } from 'node:fs/promises';

const content = 'Hello, Node.js!\nSecond line here.';

try {
  await writeFile('output.txt', content, { encoding: 'utf8' });
  console.log('File written successfully.');
} catch (err) {
  console.error('Failed to write file:', err.message);
  process.exit(1);
}
```

- `writeFile` **overwrites** the file if it already exists.
- Omit `encoding` when writing a `Buffer` of binary data.

---

### 2. One-shot write (callback-based)

```js
// write-callback.js
const { writeFile } = require('node:fs');

writeFile('output.txt', 'Hello from the callback API.', { encoding: 'utf8' }, (err) => {
  if (err) {
    console.error('Failed to write file:', err.message);
    return;
  }
  console.log('File written successfully.');
});
```

---

### 3. Synchronous write — only for scripts / startup code

Blocks the event loop. **Never use inside an HTTP request handler or any hot path.**

```js
const { writeFileSync } = require('node:fs');

try {
  writeFileSync('output.txt', 'Hello synchronously!', { encoding: 'utf8' });
} catch (err) {
  console.error('Failed:', err.message);
  process.exit(1);
}
```

---

### 4. Appending to an existing file

```js
import { appendFile } from 'node:fs/promises';

await appendFile('log.txt', `[${new Date().toISOString()}] Event happened\n`, 'utf8');
```

`appendFile` creates the file if it does not exist, then appends. Equivalent to passing `{ flag: 'a' }` to `writeFile`.

---

### 5. Controlling file behaviour with `flag`

```js
// 'w'  — overwrite (default)
await writeFile('out.txt', 'overwritten', { flag: 'w' });

// 'a'  — append
await writeFile('out.txt', 'appended\n', { flag: 'a' });

// 'wx' — fail if file already exists (safe create)
try {
  await writeFile('out.txt', 'new content', { flag: 'wx' });
} catch (err) {
  if (err.code === 'EEXIST') console.log('File already exists — not overwriting.');
  else throw err;
}
```

---

### 6. Stream-based writing — for large or incrementally produced data

```js
import { createWriteStream } from 'node:fs';
import { pipeline } from 'node:stream/promises';
import { Readable } from 'node:stream';

async function* generateRows(count) {
  for (let i = 0; i < count; i++) {
    yield `Row ${i}: ${'x'.repeat(80)}\n`;
  }
}

const destination = createWriteStream('large-output.txt', { encoding: 'utf8' });

// pipeline() propagates errors and closes all streams on failure
await pipeline(Readable.from(generateRows(1_000_000)), destination);
```

Memory stays flat because each chunk is written and freed before the next is generated.

---

### 7. Error handling — key codes to know

```js
try {
  await writeFile('/root/protected.txt', 'data');
} catch (err) {
  switch (err.code) {
    case 'EACCES': console.error('Permission denied');          break;
    case 'ENOENT': console.error('Parent directory not found'); break;
    case 'ENOSPC': console.error('Disk full');                  break;
    case 'EEXIST': console.error('File already exists');        break;
    default:       throw err;
  }
}
```

---

### Decision table

| Situation | API to reach for |
|---|---|
| Small file, modern codebase | `fs/promises` `writeFile` |
| Small file, callback codebase | `fs` `writeFile` (callback) |
| CLI script / startup config | `writeFileSync` |
| Append-only log | `appendFile` or `flag: 'a'` |
| Large file / streaming source | `createWriteStream` + `pipeline()` |
| Random-access / precise position | `fs/promises` `open` → `FileHandle.write` |

**Module system note**: examples using `import`/`await` at the top level require either an `.mjs` extension or `"type": "module"` in `package.json`. The `require()`-based examples are plain CommonJS `.js` files.
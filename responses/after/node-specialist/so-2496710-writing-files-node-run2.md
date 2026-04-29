<!-- after / node-specialist / so-2496710-writing-files-node / run 2 -->

**Duration**: 57.2s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the full answer from the node-specialist agent:

---

## Writing to files in Node.js — all main approaches

Node.js ships a built-in `node:fs` module (no install required). There are three styles to choose from: promise-based (`fs/promises`), callback-based (`fs`), and synchronous (`fs` sync methods). Prefer the promise-based API in all new code.

---

### 1. `writeFile` — write an entire file at once (most common)

This is the right choice when you have the whole content ready and just want to write (or overwrite) a file.

```js
// Using the promise API (recommended)
import { writeFile } from 'node:fs/promises';

async function main() {
  try {
    await writeFile('output.txt', 'Hello, Node.js!', { encoding: 'utf8' });
    console.log('File written successfully.');
  } catch (err) {
    console.error('Failed to write file:', err);
  }
}

main();
```

The `encoding` option defaults to `'utf8'`, so you can omit it for plain text. Pass a `Buffer` as content if you are writing binary data.

**Callback version** (older style, still works):

```js
import { writeFile } from 'node:fs';

writeFile('output.txt', 'Hello!', { encoding: 'utf8' }, (err) => {
  if (err) {
    console.error('Error:', err);
    return;
  }
  console.log('Done.');
});
```

**Synchronous version** (blocks the event loop — only use in CLI scripts or startup code, never in a server request handler):

```js
import { writeFileSync } from 'node:fs';

writeFileSync('output.txt', 'Hello!', { encoding: 'utf8' });
```

---

### 2. `appendFile` — add content to an existing file (creates it if absent)

Use this for logs or any situation where you want to keep existing content.

```js
import { appendFile } from 'node:fs/promises';

await appendFile('log.txt', `[${new Date().toISOString()}] Server started\n`, 'utf8');
```

---

### 3. `writeFile` with the `flag` option — fine-grained control

| Flag | Meaning |
|------|---------|
| `'w'` | Overwrite (default) |
| `'wx'` | Fail if the file already exists (safe creation) |
| `'a'` | Append |
| `'r+'` | Read + write, file must exist |

```js
// Fail loudly if 'config.json' already exists — prevents accidental overwrites
await writeFile('config.json', JSON.stringify(config, null, 2), { flag: 'wx', encoding: 'utf8' });
```

---

### 4. `open` + `write` — low-level, precise control

Use this when you need to write to a specific byte offset, or write multiple chunks without building a large in-memory string.

```js
import { open } from 'node:fs/promises';

const fh = await open('data.bin', 'w');
try {
  await fh.write(Buffer.from([0x48, 0x65, 0x6c, 0x6c, 0x6f])); // "Hello" in bytes
} finally {
  await fh.close(); // always close in a finally block
}
```

---

### 5. `createWriteStream` — write large data as a stream

When content is large or generated on-the-fly, stream it rather than buffering everything in memory. Use `pipeline()` from `node:stream/promises` so errors always propagate and the stream is closed correctly.

```js
import { createWriteStream } from 'node:fs';
import { pipeline } from 'node:stream/promises';
import { Readable } from 'node:stream';

async function writeLargeFile() {
  const source = Readable.from(
    (async function* () {
      for (let i = 0; i < 1_000_000; i++) {
        yield `Line ${i}\n`;
      }
    })()
  );

  const dest = createWriteStream('big.txt', { encoding: 'utf8' });
  await pipeline(source, dest);
  console.log('Streamed write complete.');
}

await writeLargeFile();
```

Avoid calling `.pipe()` directly — it does not propagate errors. Always use `pipeline()`.

---

### Decision guide

| Situation | Recommended API |
|-----------|----------------|
| Small file, whole content known | `fs/promises` `writeFile` |
| Appending lines (logs, CSV rows) | `fs/promises` `appendFile` |
| Must not overwrite existing file | `writeFile` with `flag: 'wx'` |
| CLI script, simplest possible code | `writeFileSync` |
| Large / streamed content | `createWriteStream` + `pipeline` |
| Precise byte-level writes | `open` + `fh.write` |

---

### Important caveats

**Always handle errors.** A write can fail due to disk-full, permissions, or a missing parent directory.

**Create directories first.** `writeFile` will throw `ENOENT` if the parent directory does not exist:

```js
import { mkdir, writeFile } from 'node:fs/promises';

await mkdir('logs/2026', { recursive: true }); // no error if already exists
await writeFile('logs/2026/app.log', 'started\n');
```

**Encoding matters for text.** The default is `'utf8'`. Passing a `Buffer` skips encoding conversion — useful for binary files.

**Atomic writes.** `writeFile` is not atomic; a crash mid-write can leave a partial file. For critical config files, write to a temp file then rename:

```js
import { writeFile, rename } from 'node:fs/promises';

await writeFile('config.json.tmp', JSON.stringify(config, null, 2), 'utf8');
await rename('config.json.tmp', 'config.json'); // atomic on same filesystem
```

**Never use sync methods in a server.** `writeFileSync` blocks the entire event loop — every concurrent request waits. Reserve sync APIs for one-shot scripts and initialization code only.
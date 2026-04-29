<!-- after / node-specialist / so-2496710-writing-files-node / run 3 -->

**Duration**: 81.9s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 81.86s > 60s

---
Here's the node-specialist's complete answer:

---

## Writing files in Node.js — a complete guide

There are four main approaches. Pick based on your context: sync for scripts/CLI tools, `fs/promises` for application code, streams for large data.

---

### 1. `fs.writeFileSync` — synchronous (blocks the event loop)

Use this only in scripts, CLI tools, or startup/shutdown code — never inside an HTTP request handler or any server hot path.

```js
const fs = require('node:fs');

// Overwrites the file if it already exists.
fs.writeFileSync('/tmp/message.txt', 'Hello, world!', 'utf8');

// With explicit options:
fs.writeFileSync('/tmp/message.txt', 'Hello, world!', {
  encoding: 'utf8',
  flag: 'w',   // 'w' = overwrite (default), 'a' = append, 'wx' = fail if exists
  mode: 0o644, // unix permissions
});

// Writing a Buffer (binary data):
const buf = Buffer.from([0x89, 0x50, 0x4e, 0x47]);
fs.writeFileSync('/tmp/image-header.bin', buf);
```

Errors surface as thrown exceptions — wrap in `try/catch`:

```js
try {
  fs.writeFileSync('/root/protected.txt', 'data');
} catch (err) {
  console.error('Write failed:', err.message);
}
```

---

### 2. `fs.writeFile` — callback-based async (legacy style)

Avoid in new code. Use `fs/promises` instead.

```js
const fs = require('node:fs');

fs.writeFile('/tmp/message.txt', 'Hello, world!', 'utf8', (err) => {
  if (err) { console.error('Write failed:', err); return; }
  console.log('File written successfully.');
});
```

---

### 3. `fs/promises` — the modern async API (recommended)

```js
const { writeFile, appendFile, open } = require('node:fs/promises');

// Basic write
await writeFile('/tmp/message.txt', 'Hello, world!', 'utf8');

// Append instead of overwrite
await appendFile('/tmp/log.txt', `[${new Date().toISOString()}] Event happened\n`);

// Atomic write: write to temp file, then rename (avoids partial writes on crash)
async function atomicWrite(path, data) {
  const tmp = `${path}.tmp`;
  const fh = await open(tmp, 'w', 0o644);
  try {
    await fh.writeFile(data, 'utf8');
    await fh.sync(); // flush OS buffer to disk
  } finally {
    await fh.close();
  }
  await require('node:fs/promises').rename(tmp, path);
}
```

---

### 4. Streams — for large files or incrementally generated data

#### 4a. `fs.createWriteStream` directly (with backpressure handling)

```js
const fs = require('node:fs');

async function writeLargeFile(outputPath) {
  const ws = fs.createWriteStream(outputPath, { encoding: 'utf8' });

  for (let i = 0; i < 1_000_000; i++) {
    const ok = ws.write(`row ${i}: ${'x'.repeat(80)}\n`);
    if (!ok) {
      await new Promise((resolve) => ws.once('drain', resolve));
    }
  }

  await new Promise((resolve, reject) => {
    ws.end();
    ws.on('finish', resolve);
    ws.on('error', reject);
  });
}
```

#### 4b. `pipeline()` — preferred for connecting streams (handles errors and cleanup)

```js
const { pipeline } = require('node:stream/promises');
const { Readable, Transform } = require('node:stream');
const fs = require('node:fs');

async function writeFromSource(outputPath) {
  await pipeline(
    Readable.from(generateRows()),
    new Transform({
      objectMode: true,
      transform(row, _enc, cb) {
        cb(null, JSON.stringify(row) + '\n'); // NDJSON
      },
    }),
    fs.createWriteStream(outputPath),
  );
}

async function* generateRows() {
  for (let i = 0; i < 1_000_000; i++) {
    yield { id: i, value: Math.random() };
  }
}
```

---

### Flag reference

| Flag | Behaviour |
|------|-----------|
| `'w'` | Overwrite (default). Creates file if absent. |
| `'wx'` | Like `'w'` but **fails** if the file already exists. |
| `'a'` | Append. Creates file if absent. |
| `'ax'` | Like `'a'` but fails if file already exists. |
| `'r+'` | Read + write. Fails if file does not exist. |

---

### Key caveats

- **Encoding**: Explicitly pass `'utf8'` when writing strings. `Buffer` inputs skip encoding (raw bytes).
- **Partial writes**: `writeFile` is not atomic. Use the write-to-temp-then-rename pattern when data integrity matters.
- **Backpressure**: Always check `stream.write()`'s return value and await `'drain'`, or use `pipeline()` which handles it for you.
- **Directory must exist**: Both `writeFile` and `createWriteStream` throw `ENOENT` if the parent directory is missing — create it first with `fs.promises.mkdir(dir, { recursive: true })`.

---

### Quick decision guide

```
Need to write a file...
│
├─ In a script / CLI / startup?          ──► fs.writeFileSync
├─ In async app code, small/medium data? ──► fs/promises writeFile
├─ Appending log lines?                  ──► fs/promises appendFile
├─ Large data / streaming source?        ──► pipeline() + createWriteStream
└─ Need crash-safe atomic writes?        ──► write to .tmp + rename
```
<!-- before / node-specialist / so-2496710-writing-files-node / run 2 -->

**Duration**: 32.7s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the answer from the Node.js specialist:

---

Node.js provides several built-in methods for writing files through the `fs` module. Here is a breakdown of the main approaches and when to use each.

---

## 1. `fs.writeFile` (Async, recommended for most cases)

This is the standard non-blocking approach. It writes data to a file, replacing the file if it already exists.

```js
const fs = require('fs/promises');

async function writeFile() {
  try {
    await fs.writeFile('/path/to/file.txt', 'Hello, World!', 'utf8');
    console.log('File written successfully.');
  } catch (err) {
    console.error('Error writing file:', err);
  }
}

writeFile();
```

---

## 2. `fs.writeFileSync` (Synchronous, blocks the event loop)

Blocks execution until the write completes. Only use this in scripts, CLI tools, or startup config — **never** in a server request handler.

```js
const fs = require('fs');

try {
  fs.writeFileSync('/path/to/file.txt', 'Hello, World!', 'utf8');
  console.log('File written successfully.');
} catch (err) {
  console.error('Error writing file:', err);
}
```

---

## 3. `fs.appendFile` (Async append, does not overwrite)

Appends data without overwriting. Creates the file if it doesn't exist. Ideal for logs and audit trails.

```js
const fs = require('fs/promises');

await fs.appendFile('/path/to/log.txt', 'User logged in\n', 'utf8');
```

---

## 4. `fs.createWriteStream` (Streams, for large files)

Use streams when writing large amounts of data or piping from another source — keeps memory usage low regardless of file size.

```js
const fs = require('fs');

const stream = fs.createWriteStream('/path/to/largefile.txt', { encoding: 'utf8' });

stream.on('finish', () => console.log('Done.'));
stream.on('error', (err) => console.error(err));

stream.write('chunk 1\n');
stream.write('chunk 2\n');
stream.end();
```

---

## Quick Reference

| Method | Async | Overwrites | Best For |
|---|---|---|---|
| `fs.writeFile` / `fs/promises` | Yes | Yes | General-purpose async writes |
| `fs.writeFileSync` | No (blocks) | Yes | Scripts, CLI tools, startup only |
| `fs.appendFile` | Yes | No (appends) | Logs, audit trails |
| `fs.createWriteStream` | Yes (streaming) | Yes (by default) | Large files, piping, continuous writes |

**Key takeaways:**
- Prefer `fs/promises` with `async/await` over callback style for readability and proper error handling.
- Never use `*Sync` methods inside an HTTP request handler.
- For files larger than ~50–100 MB or streaming pipelines, always use `createWriteStream` to avoid loading everything into memory.
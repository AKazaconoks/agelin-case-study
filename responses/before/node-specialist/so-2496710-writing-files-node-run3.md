<!-- before / node-specialist / so-2496710-writing-files-node / run 3 -->

**Duration**: 46.8s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the node-specialist's answer to your StackOverflow question:

---

Node.js provides several built-in ways to write files through the `fs` module. Here is a thorough breakdown of the main approaches:

---

## 1. `fs.promises.writeFile` — Write entire file at once (recommended)

The most common approach. Creates the file if it doesn't exist, overwrites if it does.

**Async/await (modern, recommended):**
```js
const fs = require('fs/promises');

async function writeData() {
  try {
    await fs.writeFile('/path/to/file.txt', 'Hello, World!', 'utf8');
    console.log('File written successfully.');
  } catch (err) {
    console.error('Error writing file:', err);
  }
}
```

**Callback style (legacy):**
```js
const fs = require('fs');

fs.writeFile('/path/to/file.txt', 'Hello, World!', 'utf8', (err) => {
  if (err) { console.error(err); return; }
  console.log('Done.');
});
```

---

## 2. `fs.promises.appendFile` — Append without truncating

```js
const fs = require('fs/promises');

await fs.appendFile('/path/to/app.log', 'New log entry\n', 'utf8');
```

---

## 3. `fs.writeFileSync` — Synchronous write (use sparingly)

Blocks the event loop. Only acceptable in CLI tools or startup scripts — **never** in a server request path.

```js
const fs = require('fs');
fs.writeFileSync('/path/to/file.txt', 'Synchronous write', 'utf8');
```

---

## 4. `fs.createWriteStream` — For large or incremental data

Best for large files, piping from another stream, or line-by-line logging.

```js
const fs = require('fs');

const stream = fs.createWriteStream('/path/to/large-file.txt', { encoding: 'utf8' });

stream.write('First chunk\n');
stream.write('Second chunk\n');
stream.end();

stream.on('finish', () => console.log('Done.'));
stream.on('error', (err) => console.error(err));
```

---

## 5. Low-level `fs.open` + `fh.write` — Fine-grained control

```js
const fs = require('fs/promises');

const fh = await fs.open('/path/to/file.txt', 'w');
try {
  await fh.write('Line one\n', 0, 'utf8');
  await fh.write('Line two\n', null, 'utf8');
} finally {
  await fh.close();
}
```

Common open flags: `'w'` (write/truncate), `'wx'` (write, fail if exists), `'a'` (append), `'r+'` (read+write).

---

## Key recommendations

| Scenario | Recommended API |
|---|---|
| Default / most cases | `fs.promises.writeFile` |
| Appending / logging | `fs.promises.appendFile` or `WriteStream` |
| Large files / piping | `fs.createWriteStream` |
| CLI / startup scripts | `fs.writeFileSync` |

- Always handle errors — unhandled write errors cause silent data loss.
- Default encoding for strings is `'utf8'`. For binary data, pass a `Buffer`.
- No third-party packages required — all of the above is Node.js core.

---

## Minimal working example

```js
const fs = require('fs/promises');
const path = require('path');

async function run() {
  const filePath = path.join('/tmp', 'example.txt');

  await fs.writeFile(filePath, 'Hello, Node.js!\n', 'utf8');
  await fs.appendFile(filePath, 'A second line.\n', 'utf8');

  const content = await fs.readFile(filePath, 'utf8');
  console.log(content);
  // Hello, Node.js!
  // A second line.
}

run().catch(console.error);
```
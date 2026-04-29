<!-- before / node-specialist / so-2496710-writing-files-node / run 1 -->

**Duration**: 32.9s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here's the answer from the Node.js specialist:

---

There are several ways to write to files in Node.js depending on your use case:

---

## 1. `fs.writeFile` — Async, overwrites the file

```js
const fs = require('fs');

fs.writeFile('/path/to/file.txt', 'Hello, Node.js!', 'utf8', (err) => {
  if (err) {
    console.error('Failed to write file:', err);
    return;
  }
  console.log('File written successfully.');
});
```

**When to use:** The default choice for async writes where the file fits in memory.

---

## 2. `fs.writeFileSync` — Synchronous, overwrites the file

```js
const fs = require('fs');

try {
  fs.writeFileSync('/path/to/file.txt', 'Hello, Node.js!', 'utf8');
  console.log('File written successfully.');
} catch (err) {
  console.error('Failed to write file:', err);
}
```

**When to use:** Scripts, CLI tools, or init code — never in a hot request path.

---

## 3. `fs.appendFile` / `fs.appendFileSync` — Append to existing file

```js
const fs = require('fs');

fs.appendFile('/path/to/file.txt', '\nAppended line.', 'utf8', (err) => {
  if (err) throw err;
  console.log('Data appended.');
});
```

**When to use:** Append-only logs, audit trails, or incrementally growing files.

---

## 4. `fs.createWriteStream` — Streaming writes for large data

```js
const fs = require('fs');

const stream = fs.createWriteStream('/path/to/large-file.txt', { encoding: 'utf8' });

stream.write('First chunk\n');
stream.write('Second chunk\n');

stream.end(() => {
  console.log('All chunks written and stream closed.');
});

stream.on('error', (err) => {
  console.error('Stream error:', err);
});
```

You can also pipe a readable directly into it:

```js
fs.createReadStream('/source.txt').pipe(fs.createWriteStream('/dest.txt'));
```

**When to use:** Files larger than a few MB, piped HTTP responses, log rotation.

---

## 5. `fs/promises` — Modern async/await API (Node.js 14+)

```js
const fs = require('fs/promises');

async function writeData() {
  try {
    await fs.writeFile('/path/to/file.txt', 'Hello from promises!', 'utf8');
    await fs.appendFile('/path/to/file.txt', '\nAppended line.', 'utf8');
  } catch (err) {
    console.error('File operation failed:', err);
  }
}
```

**When to use:** Any modern Node.js 14+ codebase — this is the preferred pattern.

---

## Quick reference

| Method | Blocking | Overwrites | Best for |
|---|---|---|---|
| `fs.writeFile` | No | Yes | General async writes |
| `fs.writeFileSync` | Yes | Yes | Scripts / init code |
| `fs.appendFile` | No | No | Logs / incremental writes |
| `fs.createWriteStream` | No | Yes* | Large files / streams |
| `fs/promises` APIs | No | Depends | Modern async/await code |

*Pass `{ flags: 'a' }` to `createWriteStream` to append instead of overwrite.
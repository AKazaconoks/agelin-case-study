<!-- before / node-specialist / so-3133243-current-script-path / run 1 -->

**Duration**: 31.4s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here's the answer from the Node.js specialist:

---

This is a classic Node.js question with different answers depending on which module system you are using.

## CommonJS (`.js` with no `"type": "module"`, or `.cjs` files)

Node.js injects two special variables into every CommonJS module:

- `__filename` — absolute path to the current file
- `__dirname` — absolute path to the directory containing the current file

```js
// /home/kyle/some/dir/file.js

console.log(__filename);
// => /home/kyle/some/dir/file.js

console.log(__dirname);
// => /home/kyle/some/dir
```

These are not globals — they're injected by the CommonJS module wrapper, so they correctly reflect the file they appear in even when `require()`'d from elsewhere.

---

## ES Modules (`.mjs`, or `.js` with `"type": "module"`)

ESM does not inject `__filename` or `__dirname` — using them throws a `ReferenceError`. Instead, ESM exposes `import.meta.url`, a `file://` URL string for the current module. Reconstruct the path equivalents like this:

```js
import { fileURLToPath } from 'node:url';
import { dirname } from 'node:path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

console.log(__dirname);
// => /home/kyle/some/dir
```

You can also use the `URL` constructor to resolve sibling files without ever creating a string path — and Node's `fs` methods accept URL objects directly:

```js
const config = JSON.parse(readFileSync(new URL('./config.json', import.meta.url)));
```

---

## Why `process.cwd()` is wrong here

`process.cwd()` returns the working directory of the **process** — wherever the shell was when you ran `node`. It changes if the user `cd`s elsewhere before running your script. Always use the file-relative APIs when loading assets that ship alongside your code.

---

## Quick reference

| Need | CommonJS | ESM |
|---|---|---|
| Path to current file | `__filename` | `fileURLToPath(import.meta.url)` |
| Path to current directory | `__dirname` | `path.dirname(fileURLToPath(import.meta.url))` |
| Resolve a sibling path | `path.join(__dirname, 'foo.txt')` | `fileURLToPath(new URL('./foo.txt', import.meta.url))` |
| Pass to `fs` without converting | `__dirname` (string) | `new URL('./foo.txt', import.meta.url)` (URL object works directly) |
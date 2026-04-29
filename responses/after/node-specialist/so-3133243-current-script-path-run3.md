<!-- after / node-specialist / so-3133243-current-script-path / run 3 -->

**Duration**: 24.9s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the answer from the node-specialist agent:

---

## CommonJS

Node injects two module-scoped variables into every CJS file:

```js
console.log(__filename); // /home/kyle/some/dir/file.js
console.log(__dirname);  // /home/kyle/some/dir
```

These are always absolute and always refer to the file being executed, regardless of where Node was invoked from.

---

## ESM (`"type": "module"` or `.mjs` files)

`__filename` and `__dirname` do not exist in ESM. Use `import.meta.url` instead:

```js
import { fileURLToPath } from 'node:url';
import { dirname } from 'node:path';

const __filename = fileURLToPath(import.meta.url);
const __dirname  = dirname(__filename);

console.log(__filename); // /home/kyle/some/dir/file.js
console.log(__dirname);  // /home/kyle/some/dir
```

`import.meta.url` is a `file://` URL string (e.g. `file:///home/kyle/some/dir/file.js`), so `fileURLToPath` is required to turn it into a plain filesystem path before `dirname` can strip the filename.

---

## Why not `process.cwd()`?

`process.cwd()` returns the working directory of the Node *process* — wherever the shell was when the command was run — not the location of the script. It changes if anything in your app calls `process.chdir()`. Use it only when you intentionally need the launch directory (e.g. resolving a path the user typed in a CLI argument).

---

## Quick reference

| Need | CJS | ESM |
|---|---|---|
| Absolute path to current file | `__filename` | `fileURLToPath(import.meta.url)` |
| Directory of current file | `__dirname` | `dirname(fileURLToPath(import.meta.url))` |
| Process working directory | `process.cwd()` | `process.cwd()` |
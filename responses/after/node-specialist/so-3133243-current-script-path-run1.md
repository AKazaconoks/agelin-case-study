<!-- after / node-specialist / so-3133243-current-script-path / run 1 -->

**Duration**: 27.6s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the answer from the node-specialist:

---

## Getting the script's directory in Node.js

`process.cwd()` returns the working directory of the process (where `node` was invoked), not where the script lives. Here's what to use instead:

### CommonJS (`.js` / `.cjs` without `"type": "module"`)

Node.js injects two module-scoped variables automatically:

```js
console.log(__filename); // /home/kyle/some/dir/file.js
console.log(__dirname);  // /home/kyle/some/dir
```

`__dirname` is almost always what you want. Both are absolute paths resolved at module load time, unaffected by `process.chdir()` or how the process was invoked.

---

### ESM (`.mjs` or `.js` with `"type": "module"`)

`__filename` and `__dirname` don't exist in ESM. Use `import.meta.url` and convert it with `node:url`:

```js
import { fileURLToPath } from 'node:url';
import { dirname } from 'node:path';

const __filename = fileURLToPath(import.meta.url);
const __dirname  = dirname(__filename);

console.log(__filename); // /home/kyle/some/dir/file.js
console.log(__dirname);  // /home/kyle/some/dir
```

`fileURLToPath` is necessary because `import.meta.url` is a `file:///...` URL string — passing it raw to `path.join` or `fs` APIs produces wrong results on Windows and paths with spaces.

---

### Node 21.2+ shortcut for ESM

Since Node 21.2.0, these are available natively — no polyfill needed:

```js
console.log(import.meta.filename); // /home/kyle/some/dir/file.js
console.log(import.meta.dirname);  // /home/kyle/some/dir
```

---

### Quick reference

| Context | File path | Directory |
|---|---|---|
| CJS | `__filename` | `__dirname` |
| ESM (all versions) | `fileURLToPath(import.meta.url)` | `dirname(fileURLToPath(import.meta.url))` |
| ESM (Node >= 21.2) | `import.meta.filename` | `import.meta.dirname` |

> Note: `process.argv[1]` holds the entry-point script path as passed on the command line, but it's not guaranteed to be an absolute path, so avoid it for resolving paths inside individual modules.
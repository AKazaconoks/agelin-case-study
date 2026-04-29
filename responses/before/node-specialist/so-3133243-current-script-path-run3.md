<!-- before / node-specialist / so-3133243-current-script-path / run 3 -->

**Duration**: 31.7s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here's the answer from the node-specialist:

---

## Getting the Current Script's Path in Node.js

The right approach depends on which module system you're using.

---

### 1. CommonJS (classic `require`-based)

Node.js automatically injects two module-scoped variables into every CommonJS file:

- `__filename` — absolute path to the **current file**
- `__dirname` — absolute path to the **directory containing the current file**

```js
// /home/kyle/some/dir/file.js

console.log(__filename);
// => /home/kyle/some/dir/file.js

console.log(__dirname);
// => /home/kyle/some/dir
```

These are not globals — they're injected per-module, so they always refer to the file where they appear, regardless of how the script was invoked.

---

### 2. ES Modules (`import`/`export` syntax)

ESM does **not** have `__filename` or `__dirname` (accessing them throws a `ReferenceError`). Instead, use `import.meta.url` with Node's built-in `url` and `path` modules:

```js
// /home/kyle/some/dir/file.mjs
import { fileURLToPath } from 'node:url';
import { dirname } from 'node:path';

const __filename = fileURLToPath(import.meta.url);
// => /home/kyle/some/dir/file.mjs

const __dirname = dirname(__filename);
// => /home/kyle/some/dir
```

`fileURLToPath` is required because `import.meta.url` is a `file://` URI (e.g. `file:///home/kyle/some/dir/file.mjs`), not a plain path. Passing it directly to `path` functions will produce incorrect results.

---

### Key Caveats

- **`process.cwd()` is not the same thing.** It returns the working directory of the *process* (wherever the terminal was when `node` was invoked) — not the location of the source file.
- **Symlinks** are resolved in both cases, so the path will point to the real file, not the symlink.
- A file is treated as ESM if it uses `.mjs`, or `.js` inside a package with `"type": "module"` in `package.json`. Otherwise it's CommonJS.

---

### Quick Reference

| Need | CommonJS | ESM |
|---|---|---|
| Current file path | `__filename` | `fileURLToPath(import.meta.url)` |
| Current directory | `__dirname` | `dirname(fileURLToPath(import.meta.url))` |
| Process working dir | `process.cwd()` | `process.cwd()` |
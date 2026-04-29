<!-- before / node-specialist / so-3133243-current-script-path / run 2 -->

**Duration**: 36.1s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here's the answer from the Node.js specialist:

---

## Getting the Script's Path in Node.js

The approach differs depending on whether you're using CommonJS or ES Modules.

---

### 1. CommonJS (the classic solution)

In CommonJS (`.js` without `"type": "module"`, or `.cjs`), Node.js automatically injects two module-scoped variables:

- `__filename` — absolute path to the **current file**
- `__dirname` — absolute path to the **directory** containing it

```js
// /home/kyle/some/dir/file.js

console.log(__filename);
// → /home/kyle/some/dir/file.js

console.log(__dirname);
// → /home/kyle/some/dir

const path = require('path');
const configPath = path.join(__dirname, 'config', 'settings.json');
// → /home/kyle/some/dir/config/settings.json
```

These are injected **per-module**, so they always reflect the file where they're written — not the entry point, not the working directory.

---

### 2. ES Modules (the modern solution)

ESM files (`.mjs`, or `.js` with `"type": "module"`) do **not** have `__dirname`/`__filename`. Use `import.meta.url` instead:

```js
// /home/kyle/some/dir/file.mjs
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
// → /home/kyle/some/dir/file.mjs

const __dirname = dirname(__filename);
// → /home/kyle/some/dir

const configPath = join(__dirname, 'config', 'settings.json');
// → /home/kyle/some/dir/config/settings.json
```

This `fileURLToPath` + `dirname` pattern is the standard community polyfill for ESM.

---

### 3. Important Caveats

**`process.cwd()` is not the same thing.** It returns the shell's working directory when `node` was invoked, not the file's location. Never use it to resolve paths relative to your source files.

**`__dirname` throws a `ReferenceError` in ESM.** If you migrate a CommonJS file to ESM and forget the polyfill, you'll get `ReferenceError: __dirname is not defined`.

**Node.js v21.2+ shorthand.** Newer Node versions added `import.meta.dirname` and `import.meta.filename` directly:

```js
// Node.js >= 21.2 only
console.log(import.meta.dirname);  // → /home/kyle/some/dir
console.log(import.meta.filename); // → /home/kyle/some/dir/file.mjs
```

For compatibility across Node 18/20 LTS, stick with the `fileURLToPath` approach.

---

**Quick reference:**

| Need | CommonJS | ESM (universal) | ESM (Node >= 21.2) |
|---|---|---|---|
| Current file path | `__filename` | `fileURLToPath(import.meta.url)` | `import.meta.filename` |
| Current directory | `__dirname` | `dirname(fileURLToPath(import.meta.url))` | `import.meta.dirname` |
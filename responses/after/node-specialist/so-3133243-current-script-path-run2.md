<!-- after / node-specialist / so-3133243-current-script-path / run 2 -->

**Duration**: 29.4s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here's the answer from the node-specialist:

---

## CommonJS (the default module system)

Node.js injects two free variables into every CommonJS module:

```js
console.log(__filename); // /home/kyle/some/dir/file.js
console.log(__dirname);  // /home/kyle/some/dir
```

These are always absolute paths and are resolved at module load time, so they are unaffected by later calls to `process.chdir()`.

---

## ESM (`"type": "module"` in `package.json`, or `.mjs` files)

`__dirname` and `__filename` do **not** exist in ESM modules. Use `import.meta.url` instead, which is a `file://` URL string. Convert it to a filesystem path with `fileURLToPath` from the built-in `node:url` module:

```js
import { fileURLToPath } from 'node:url';
import { dirname } from 'node:path';

const __filename = fileURLToPath(import.meta.url);
const __dirname  = dirname(__filename);

console.log(__filename); // /home/kyle/some/dir/file.js
console.log(__dirname);  // /home/kyle/some/dir
```

If you only need the directory and want a one-liner:

```js
import { fileURLToPath } from 'node:url';

const __dirname = fileURLToPath(new URL('.', import.meta.url));
```

---

## Caveats and edge cases

- **`process.cwd()` vs `__dirname`** — `process.cwd()` is the working directory of the *process*; `__dirname` is the directory of the *source file*. They differ whenever you invoke a script from outside its own directory.
- **Symlinks** — Both reflect the *real* resolved path after symlinks are followed.
- **REPL / `node -e`** — `__filename` will be `[eval]` or similar, not a real path. Guard with `typeof __filename !== 'undefined'` if your code may run in both contexts.
- **Windows paths** — Always use `fileURLToPath` rather than manually stripping `file://` from `import.meta.url`; it correctly handles Windows drive letters (`C:\...`).
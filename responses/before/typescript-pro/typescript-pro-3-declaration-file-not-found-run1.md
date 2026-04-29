<!-- before / typescript-pro / typescript-pro-3-declaration-file-not-found / run 1 -->

**Duration**: 57.0s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
## Why TypeScript Cannot Find the Declaration File

### 1. The Root Cause: Missing `types` Field in `package.json`

TypeScript's module resolution does **not** use the `main` field to locate declaration files. When resolving a bare specifier like `'@ts-stack/di'`, TypeScript looks in the package's `package.json`:

1. Read the `types` (or `typings`) field — if present, use that path directly.
2. If absent, read the `main` field — strip `.js` and look for a `.d.ts` at the same location.

Step 2 sounds like it should work, but it's unreliable depending on the TypeScript version and `moduleResolution` setting. The canonical fix is to **always declare `types` explicitly**.

Your `package.json` has:
```json
"main": "dist/index.js"
```
But is missing:
```json
"types": "dist/index.d.ts"
```

The direct import path works because TypeScript resolves the concrete path, finds `dist/index.d.ts` sitting next to `dist/index.js`, and pairs them automatically — bypassing `package.json` entirely.

---

### 2. The Correct Fix

Add a `types` field to your `package.json`:

```json
{
  "name": "@ts-stack/di",
  "main": "dist/index.js",
  "types": "dist/index.d.ts"
}
```

That's the minimal, sufficient fix. TypeScript will now resolve `'@ts-stack/di'` to `dist/index.d.ts` unambiguously, regardless of `moduleResolution` strategy.

---

### 3. Modern Best Practices

#### The `exports` Field (TypeScript 4.7+)

The `exports` field is the modern replacement for `main`. TypeScript 4.7+ understands it when `"moduleResolution"` is `"bundler"`, `"node16"`, or `"nodenext"`.

For a CJS-only package:

```json
{
  "main": "dist/index.js",
  "types": "dist/index.d.ts",
  "exports": {
    ".": {
      "types": "dist/index.d.ts",
      "default": "dist/index.js"
    }
  }
}
```

> **Important:** The `types` condition inside `exports` must come **before** `default` — TypeScript processes conditions in order.

#### Dual CJS + ESM Publishing

```json
{
  "main": "dist/cjs/index.js",
  "types": "dist/cjs/index.d.ts",
  "exports": {
    ".": {
      "import": {
        "types": "dist/esm/index.d.ts",
        "default": "dist/esm/index.js"
      },
      "require": {
        "types": "dist/cjs/index.d.ts",
        "default": "dist/cjs/index.js"
      }
    }
  }
}
```

#### Field Summary

| Field | Required? | Purpose |
|---|---|---|
| `main` | Yes (legacy) | CJS entry for Node.js and legacy tools |
| `types` | **Yes** | Declaration file entry for all TypeScript versions |
| `exports` | Recommended | Precise, conditional entry points (Node 12+, TS 4.7+) |
| `module` | Optional | ESM entry for older bundlers only |

**The bottom line:** `types` in `package.json` is not optional when publishing a TypeScript library. TypeScript will not reliably infer it from `main` alone across different `moduleResolution` strategies.
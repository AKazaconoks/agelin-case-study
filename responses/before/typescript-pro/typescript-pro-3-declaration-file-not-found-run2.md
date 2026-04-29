<!-- before / typescript-pro / typescript-pro-3-declaration-file-not-found / run 2 -->

**Duration**: 58.1s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here's the answer from the TypeScript expert:

---

## Root Cause

TypeScript's module resolver behaves differently from Node.js's. Node finds `@ts-stack/di` via `"main": "dist/index.js"` in `package.json` and stops. TypeScript goes further — it needs to find the `.d.ts` entry point, and **it won't reliably infer it from `"main"` alone** across all TypeScript versions and `moduleResolution` settings.

The direct path import works because TypeScript resolves the absolute `.js` path and immediately checks for a sidecar `.d.ts` in the same directory — no `package.json` parsing needed.

---

## The Fix: Add a `"types"` Field to `package.json`

```json
{
  "name": "@ts-stack/di",
  "main": "dist/index.js",
  "types": "dist/index.d.ts",
  "files": ["dist"]
}
```

That's the minimal one-line fix. TypeScript checks `"types"` (or the alias `"typings"`) explicitly, and this works across all TypeScript versions and `moduleResolution` modes.

---

## Supporting `tsconfig.json` Settings (in the package itself)

```jsonc
{
  "compilerOptions": {
    "declaration": true,       // Emit .d.ts files — required
    "declarationMap": true,    // Emit .d.ts.map for "Go to Definition" in IDEs
    "outDir": "./dist",        // Must match "main"/"types" paths in package.json
    "rootDir": "./src",
    "strict": true
  }
}
```

---

## Why It Fails Under Newer `moduleResolution` Settings

Under `"moduleResolution": "node16"`, `"nodenext"`, or `"bundler"` (modern TypeScript), the resolver is stricter and **requires** an explicit `"exports"` map with `"types"` conditions for proper resolution. In that case, a full `package.json` looks like:

```json
{
  "main": "dist/index.js",
  "types": "dist/index.d.ts",
  "exports": {
    ".": {
      "import": { "types": "./dist/esm/index.d.ts", "default": "./dist/esm/index.js" },
      "require": { "types": "./dist/cjs/index.d.ts", "default": "./dist/cjs/index.js" }
    }
  }
}
```

> **Key gotcha:** `"types"` must come *before* `"default"` in each condition block — TypeScript resolves conditions in order and stops at the first match.

---

## Quick Publish Checklist

1. `"declaration": true` in `tsconfig.json`
2. `"types": "dist/index.d.ts"` in `package.json`
3. `"files": ["dist"]` so `.d.ts` files are actually included in the tarball
4. Run `npm pack --dry-run` to verify `.d.ts` files are present before publishing
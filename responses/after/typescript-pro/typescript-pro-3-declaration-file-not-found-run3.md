<!-- after / typescript-pro / typescript-pro-3-declaration-file-not-found / run 3 -->

**Duration**: 70.3s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 70.35s > 60s

---
Here is the full answer from the TypeScript agent:

---

## Why TypeScript can't find the `.d.ts` even though it exists

TypeScript's module resolution for a bare specifier like `@ts-stack/di` works in **two separate passes**:

**Pass 1 — find the JavaScript entry point**
TypeScript reads `package.json` and looks at `"main"`. Your `"main": "dist/index.js"` tells Node how to load the package at runtime. TypeScript does *not* assume the `.d.ts` lives next to that `.js` file.

**Pass 2 — find the declaration file**
TypeScript looks, in this order, for the *types* entry point:
1. `"types"` field in `package.json`
2. `"typings"` field in `package.json` (alias)
3. If neither exists, it looks for `index.d.ts` at the **package root** (next to `package.json`), **NOT** inside `dist/`

That's the trap. Your compiled types are in `dist/index.d.ts`, but TypeScript searches for `index.d.ts` at the package root. It finds nothing, falls back to `any`, and emits the error.

The direct-path import works because TypeScript then looks for `dist/index.d.ts` right next to `dist/index.js` — and that file exists.

---

## The fix — `package.json` before/after

**Before (broken):**
```json
{
  "name": "@ts-stack/di",
  "main": "dist/index.js"
}
```

**After (fixed):**
```json
{
  "name": "@ts-stack/di",
  "main": "dist/index.js",
  "types": "dist/index.d.ts"
}
```

That single `"types"` field is the minimum required fix.

For consumers using modern `"moduleResolution": "node16"` / `"bundler"`, also add an `"exports"` block (the `"types"` condition **must** come before `"default"`):

```json
{
  "main": "dist/index.js",
  "types": "dist/index.d.ts",
  "exports": {
    ".": {
      "import": {
        "types": "dist/index.d.ts",
        "default": "dist/index.js"
      },
      "require": {
        "types": "dist/index.d.ts",
        "default": "dist/index.js"
      }
    }
  }
}
```

---

## `tsconfig.json` settings that matter

**Library side** — controls whether `.d.ts` files are emitted:
```jsonc
{
  "compilerOptions": {
    "outDir": "dist",
    "declaration": true,      // emit .d.ts alongside every .js — REQUIRED
    "declarationMap": true    // optional: .d.ts.map for "go to source"
  }
}
```

Without `"declaration": true`, no `.d.ts` files are generated at all.

---

## Full TypeScript type-resolution lookup order (`"moduleResolution": "node"`)

```
1. Find node_modules/@ts-stack/di/package.json

2. Read "types" field  →  use that path as the .d.ts entry point
   Read "typings" field →  same thing ("typings" is a synonym)

3. If neither field exists:
     Look for  node_modules/@ts-stack/di/index.d.ts  (package root)

4. If that doesn't exist:
     Try "main" value with .js replaced by .d.ts  (dist/index.d.ts)
     (Added in TS 4.7 — not reliable in older toolchains)

5. If nothing found:
     Module implicitly has type 'any'  ← this is what you're hitting
```

Step 4's `"main"` fallback is why it "just works" in newer TypeScript sometimes — but it's an undocumented implementation detail, not a specified behavior. Always set `"types"` explicitly.

---

## Checklist for library authors

- `tsconfig.json`: `"declaration": true`
- `package.json`: `"types": "dist/index.d.ts"`
- `package.json`: If targeting `node16`/`bundler` consumers, add an `"exports"` block with `"types"` condition placed **before** `"default"`
- Never rely on the implicit `"main"` → `.d.ts` fallback
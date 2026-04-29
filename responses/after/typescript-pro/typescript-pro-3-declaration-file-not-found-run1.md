<!-- after / typescript-pro / typescript-pro-3-declaration-file-not-found / run 1 -->

**Duration**: 71.2s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 71.16s > 60s

---
Here is the full answer from the TypeScript expert agent:

---

## Why TypeScript Can't Find the Declaration File

### 1. How TypeScript Resolves Types for a Package Import

When you write `import { Injector } from '@ts-stack/di'`, TypeScript uses the **`moduleResolution`** algorithm to locate both the runtime file and its types. Under classic `node` moduleResolution:

1. Read `package.json` in the package root.
2. Look at the `main` field → `dist/index.js`.
3. **Look for types** by checking, in order:
   - The `types` (or `typings`) field in `package.json`.
   - If absent, strip `.js` from `main` and look for a sibling `.d.ts` — i.e. `dist/index.d.ts`.

So why does the error still occur? The most common causes:

- **A `types` field is present but points nowhere** — e.g. `"types": "index.d.ts"` instead of `"types": "dist/index.d.ts"`.
- **The `dist/` folder was excluded from the published package** via `.npmignore` or a `files` whitelist that forgot to include `dist/`.
- **`moduleResolution` is set to `classic`** in the consumer's `tsconfig.json`, which ignores `package.json` fields entirely.

---

### 2. The Correct Fix — Add a `types` Field to `package.json`

The explicit and reliable fix is to add a `types` field pointing at the root declaration file:

```json
{
  "main": "dist/index.js",
  "types": "dist/index.d.ts"
}
```

Also make sure the `dist/` folder is actually shipped:

```json
{
  "name": "@ts-stack/di",
  "version": "1.0.0",
  "main": "dist/index.js",
  "types": "dist/index.d.ts",
  "files": ["dist"]
}
```

The `files` array is a silent frequent culprit: `.d.ts` files exist locally but are stripped during `npm publish`.

Also verify `"declaration": true` is set in the package's own `tsconfig.json` so `.d.ts` files are emitted at all.

---

### 3. Options for Consumers Who Don't Control the Package

**Option A — `paths` alias in `tsconfig.json`**

Create a local stub `typings/@ts-stack/di/index.d.ts`:

```ts
declare module '@ts-stack/di' {
  export class Injector { /* ... */ }
}
```

Wire it in `tsconfig.json`:

```json
{
  "compilerOptions": {
    "baseUrl": ".",
    "paths": {
      "@ts-stack/di": ["typings/@ts-stack/di/index.d.ts"]
    }
  }
}
```

**Option B — Ambient declaration (quick, loses types)**

In any `.d.ts` included by your `tsconfig.json`:

```ts
declare module '@ts-stack/di';
```

This silences the error but types everything as `any`.

**Option C — Contribute to `@types/ts-stack__di` on DefinitelyTyped**

TypeScript automatically probes `node_modules/@types/<name>`. Scoped packages like `@ts-stack/di` map to `@types/ts-stack__di` (the `/` becomes `__`).

---

### 4. The `exports` Field (Node 12+ / TypeScript 4.7+)

When `exports` is present, it takes priority over `main`, and TypeScript 4.7+ under `"moduleResolution": "node16"` or `"bundler"` **requires types to be declared inside `exports`** — the top-level `types` field is not used for subpath resolution.

A correctly written modern `package.json`:

```json
{
  "main": "dist/index.js",
  "types": "dist/index.d.ts",
  "exports": {
    ".": {
      "import": {
        "types": "./dist/index.d.ts",
        "default": "./dist/index.js"
      },
      "require": {
        "types": "./dist/index.d.ts",
        "default": "./dist/index.js"
      }
    }
  }
}
```

The `types` condition must come **before** `default`/`import`/`require` — TypeScript stops at the first matching condition.

---

### Quick Diagnostic Checklist

| Check | Command / location |
|---|---|
| Is `dist/` in the published package? | `npm pack --dry-run` |
| Does `package.json` have `types` pointing to a real file? | Check `package.json` |
| Is `"declaration": true` set? | Package's `tsconfig.json` |
| Is `moduleResolution` set to `node`/`node16`/`bundler`? | Consumer's `tsconfig.json` |
| If `exports` is present, does `"."` have a `types` condition? | `package.json` `exports` field |
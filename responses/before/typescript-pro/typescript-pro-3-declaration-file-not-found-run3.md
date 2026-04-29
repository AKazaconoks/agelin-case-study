<!-- before / typescript-pro / typescript-pro-3-declaration-file-not-found / run 3 -->

**Duration**: 64.4s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 64.38s > 60s

---
Here is the typescript-pro agent's answer:

---

## Root Cause Analysis

When you write `import { Injector } from '@ts-stack/di'`, TypeScript does **not** simply follow `main` in `package.json` the way Node.js does. It runs its own resolution algorithm to locate a **type declaration file** (`.d.ts`). Under the classic `"moduleResolution": "node"` (the default for most pre-2022 configs), the algorithm looks for types in this order:

1. `types` field in `package.json` — if present, TypeScript uses that path directly.
2. `typings` field in `package.json` — legacy alias for `types`.
3. A `.d.ts` file **co-located with** the file pointed to by `main`. So if `main` is `dist/index.js`, TypeScript looks for `dist/index.d.ts`.
4. An `index.d.ts` at the package root.

Your `package.json` only has `"main": "dist/index.js"` with no `types` field. The full-path import works because you point TypeScript **directly** at `dist/index.d.ts`, bypassing package resolution entirely.

---

## Fix 1 — Library Author: Add `types` to `package.json` (Minimum Required Change)

```json
{
  "name": "@ts-stack/di",
  "version": "1.0.0",
  "main": "dist/index.js",
  "types": "dist/index.d.ts"
}
```

This is the authoritative signal TypeScript's resolver looks for first. With this in place, the bare import resolves correctly under every `moduleResolution` mode.

---

## Fix 2 — Library Author: Enable Declaration Emit in `tsconfig.json`

If your `.d.ts` files are missing entirely, make sure your compiler config includes:

```jsonc
{
  "compilerOptions": {
    "declaration": true,     // emit .d.ts alongside every .js
    "declarationMap": true,  // optional: .d.ts.map for "go to source"
    "outDir": "./dist",
    "rootDir": "./src"
  },
  "include": ["src"]
}
```

`"declaration": true` is the critical flag. Without it, `tsc` emits only `.js` and no `.d.ts` files.

---

## Fix 3 — Consumer Workaround: `paths` Mapping

If you don't control the library, redirect resolution in your own `tsconfig.json`:

```jsonc
{
  "compilerOptions": {
    "baseUrl": ".",
    "paths": {
      "@ts-stack/di": ["node_modules/@ts-stack/di/dist/index.d.ts"]
    }
  }
}
```

---

## Fix 4 — Consumer Workaround: Ambient Module Declaration

Last resort — write a local ambient declaration file (e.g., `src/types/ts-stack__di.d.ts`):

```typescript
declare module '@ts-stack/di' {
  export class Injector {
    get<T>(token: new (...args: unknown[]) => T): T;
    // add whatever surface you need
  }
}
```

This is manual and will drift from the real library over time.

---

## Fix 5 — Consumer Workaround: Check for `@types/*`

```bash
npm install --save-dev @types/ts-stack__di
```

TypeScript's resolver automatically checks `node_modules/@types/<package-name>/` for every import.

---

## Modern `package.json` Exports and `moduleResolution` Modes

Under `"moduleResolution": "node16"`, `"nodenext"`, or `"bundler"` (TypeScript 4.7+/5.0+), TypeScript **respects the `exports` field**. The `"node"` classic mode ignores it entirely.

### Comparison Table

| `moduleResolution` | Reads `exports`? | Reads top-level `types`? | Reads `main`? |
|---|---|---|---|
| `node` | No | Yes | Yes (fallback) |
| `node16` / `nodenext` | Yes | Yes (fallback only) | No (deprecated) |
| `bundler` | Yes | Yes (fallback) | Yes |

### Recommended Modern `package.json` (covers all modes)

```json
{
  "name": "@ts-stack/di",
  "version": "2.0.0",
  "main": "dist/index.js",
  "types": "dist/index.d.ts",
  "exports": {
    ".": {
      "types": "./dist/index.d.ts",
      "default": "./dist/index.js"
    }
  },
  "files": ["dist"]
}
```

- `types` field satisfies classic `node` resolution.
- `exports["."].types` satisfies `node16`/`nodenext`/`bundler` resolution.
- `files` ensures `dist/` is actually included in the published package (a common silent failure).

---

## Library Author Checklist

1. Set `"declaration": true` in `tsconfig.json`.
2. Add `"types": "dist/index.d.ts"` in `package.json`.
3. Add an `exports` map with `"types"` conditions for modern Node.js / ESM support.
4. Add `"files": ["dist"]` to ensure the compiled output is published.
5. Verify with `npm pack` and inspect the tarball before publishing.
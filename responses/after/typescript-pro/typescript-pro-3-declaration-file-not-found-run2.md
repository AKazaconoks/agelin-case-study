<!-- after / typescript-pro / typescript-pro-3-declaration-file-not-found / run 2 -->

**Duration**: 48.9s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
## Root cause and one-line fix

TypeScript's module resolver does **not** read `"main"` to find type declarations. When you write `import ... from '@ts-stack/di'`, TypeScript looks for a `"types"` (or `"typings"`) field in `package.json`. Because yours has neither, the resolver falls back to looking for an `index.d.ts` directly in the **package root** — not in `dist/` — finds nothing, and emits the "implicitly has an 'any' type" error.

**Fix:** add a `"types"` field alongside `"main"` in your library's `package.json`:

```json
{
  "main": "dist/index.js",
  "types": "dist/index.d.ts"
}
```

That is the entire fix for the common case.

---

## Why the error fires

When TypeScript resolves a bare specifier like `'@ts-stack/di'`, it follows the Node module resolution algorithm with an extra types-specific layer on top:

1. Locate the package directory under `node_modules/@ts-stack/di/`.
2. Read `package.json`.
3. If a `"types"` (or `"typings"`) field is present, use that path as the declaration entry point.
4. If neither field exists, look for `index.d.ts` **in the package root** (not subdirectories).
5. If that also fails and `noImplicitAny` / strict is on, the import gets type `any` and the diagnostic fires.

Your compiled output lives in `dist/`, so step 4 finds nothing.

---

## Why the direct path import works

```ts
import {Injector} from '/path/to/node_modules/@ts-stack/di/dist/index.js';
```

When given a concrete path, TypeScript looks for a `.d.ts` file **next to the `.js` file with the same basename**. It finds `dist/index.d.ts` sitting beside `dist/index.js`, so types resolve cleanly.

---

## Secondary considerations

**`declaration: true` in the library's `tsconfig.json`**

The `.d.ts` files only exist in `dist/` if you built them. Ensure your library's config has:

```json
{
  "compilerOptions": {
    "declaration": true,
    "outDir": "dist"
  }
}
```

**`moduleResolution` in the consuming project**

| `moduleResolution` value | `"types"` field honoured? |
|---|---|
| `node` (classic Node 10) | Yes |
| `node16` / `nodenext` | Yes, also respects `"exports"` |
| `bundler` (TS 5.0+) | Yes, also respects `"exports"` |

**The modern `"exports"` field (dual CJS/ESM packages)**

For packages shipping both CJS and ESM, the recommended shape is:

```json
{
  "main": "dist/index.js",
  "types": "dist/index.d.ts",
  "exports": {
    ".": {
      "import": { "types": "dist/index.d.mts", "default": "dist/index.mjs" },
      "require": { "types": "dist/index.d.ts",  "default": "dist/index.js"  }
    }
  }
}
```

Under `node16`/`nodenext`/`bundler` resolution, TypeScript reads the `"types"` inside `"exports"` conditions first. The top-level `"types"` field acts as a fallback for older resolvers — keeping both is safest.

---

## Summary checklist

- Library's `tsconfig.json` has `"declaration": true` and `"outDir": "dist"`.
- Library's `package.json` has both `"main": "dist/index.js"` **and** `"types": "dist/index.d.ts"`.
- (Optional) add an `"exports"` map with nested `"types"` conditions for dual CJS/ESM.
- Republish/reinstall the package so consumers pick up the updated `package.json`.
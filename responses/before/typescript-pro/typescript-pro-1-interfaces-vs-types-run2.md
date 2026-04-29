<!-- before / typescript-pro / typescript-pro-1-interfaces-vs-types / run 2 -->

**Duration**: 59.8s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the answer from the `typescript-pro` agent:

---

## `interface` vs `type` in TypeScript

This is one of the most frequently asked TypeScript questions. For object shapes, they are nearly identical today — but they have distinct behavioral differences that matter in practice.

---

### 1. Declaration Merging (Interfaces Only)

The single most important behavioral difference: `interface` declarations with the same name in the same scope are **automatically merged**. Duplicate `type` names are a compile error.

```ts
interface Window {
  myCustomProperty: string;
}
interface Window {
  anotherProperty: number;
}
// Result: Window now has BOTH properties merged.
```

```ts
type Point = { x: number };
type Point = { y: number }; // Error: Duplicate identifier 'Point'.
```

This is the foundation of **module augmentation** — the reason `@types/*` packages can extend browser globals.

---

### 2. `extends` vs `&` — Subtle but Critical

Both support composition, but they handle **conflicting property types** differently:

```ts
interface A { prop: string; }

// interface extend — COMPILE ERROR at definition site (caught early)
interface B extends A {
  prop: number; // Error: not assignable to same property in 'A'
}

// type intersection — silently produces `never`, error only at usage site
type C = A & { prop: number };
// C.prop is typed as `string & number` = `never`
```

Prefer `interface extends` for better, earlier error messages when composing object shapes.

---

### 3. What Only `type` Can Do

```ts
// Union types — impossible with interface
type Result<T> =
  | { success: true; data: T }
  | { success: false; error: string };

// Primitive aliases
type ID = string;
type Milliseconds = number;

// Tuple types
type RGB = [number, number, number];

// Conditional types
type NonNullable<T> = T extends null | undefined ? never : T;

// Mapped types (as the alias itself)
type Readonly<T> = { readonly [K in keyof T]: T[K] };
```

---

### 4. Class `implements` — Equal Here

Both work identically as class contracts:

```ts
interface Serializable { serialize(): string; }
type Loggable = { log(): void; };

class Entity implements Serializable, Loggable { ... }
```

---

### 5. Error Messages & Performance

`interface` types are checked **by name** in error messages (`Dog`), while `type` aliases can be eagerly expanded (`{ name: string; breed: string; }`), producing verbose output. The TypeScript team [recommends `interface` over intersections](https://github.com/microsoft/TypeScript/wiki/Performance#preferring-interfaces-over-intersections) for performance in large codebases.

---

### Decision Guide

| Scenario | Use |
|---|---|
| Defining an object shape (default) | `interface` |
| Public API / library types consumers may extend | `interface` |
| Augmenting external types (`Express.Request`, etc.) | `interface` (required) |
| Union types (`A \| B`) | `type` (required) |
| Primitive/tuple aliases | `type` (required) |
| Conditional or mapped types | `type` (required) |
| Composing shapes — prefer early conflict errors | `interface extends` over `&` |

---

**Bottom line:** Use `interface` for object shapes by default, and `type` when you need unions, primitives, tuples, or conditional/mapped types. The two most important things to remember: only `interface` merges, and type intersections with conflicting members silently produce `never` rather than an early error.
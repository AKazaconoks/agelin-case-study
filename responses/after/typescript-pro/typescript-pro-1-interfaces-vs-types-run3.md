<!-- after / typescript-pro / typescript-pro-1-interfaces-vs-types / run 3 -->

**Duration**: 56.5s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the typescript-pro agent's answer:

---

This is one of the most common TypeScript questions, and the honest answer is: **for a plain object shape like the one in the question, both are functionally equivalent at runtime and nearly identical at the type level** — but they diverge in several important ways as your codebase grows.

---

## 1. Declaration merging

`interface` supports **declaration merging**: if you declare the same interface name twice, TypeScript merges them into one.

```ts
interface X { a: number }
interface X { b: string }
// X is now { a: number; b: string }
```

`type` aliases do **not** merge. Re-declaring the same `type` name is a compile error.

This matters most for augmenting third-party library types (e.g., extending `Window`, `Express.Request`), which is why ambient declaration files (`.d.ts`) almost exclusively use `interface`.

---

## 2. Extending / composing

Both can be extended, but the syntax and semantics differ.

**`interface` uses `extends`** (can extend multiple interfaces, and even `type` aliases that resolve to object shapes):

```ts
interface Animal { name: string }
interface Dog extends Animal { breed: string }
```

**`type` uses intersection (`&`)**:

```ts
type Animal = { name: string }
type Dog = Animal & { breed: string }
```

The key semantic difference: `extends` on an interface **eagerly checks compatibility**. If `Dog` adds a property that conflicts with `Animal`, you get an error at the `extends` site. With `&`, the conflict produces `never` for the conflicting property and the error may surface later and be harder to read.

---

## 3. What they can describe

This is where `type` is significantly more powerful. `type` can alias **anything**:

```ts
// Primitives
type ID = string | number;

// Unions
type Result<T> = { ok: true; value: T } | { ok: false; error: Error };

// Tuples
type Point = [number, number];

// Mapped types
type Readonly<T> = { readonly [K in keyof T]: T[K] };

// Conditional types
type NonNullable<T> = T extends null | undefined ? never : T;

// Template literal types
type EventName = `on${Capitalize<string>}`;
```

`interface` can only describe **object shapes** (including call signatures and index signatures). It cannot directly represent a union, a primitive alias, a tuple, or a conditional type.

---

## 4. Implementing in a class

A class can `implement` both. The only restriction: a class cannot `implement` a union type, because a class must satisfy a single, fully known shape.

---

## 5. Error messages and tooling readability

TypeScript tends to **expand `type` aliases** in error messages and hover info, showing the full structure inline. `interface` names are usually **preserved** as the named type in diagnostics — making errors more readable in large composed types.

---

## 6. Performance at scale

The TypeScript team has noted that `interface` is **faster to check** in large codebases. Because an interface has a single, stable identity, the compiler can cache its shape. A `type` alias built from intersections may force the compiler to re-evaluate more often. Rarely noticeable in small projects, but relevant in large monorepos.

---

## Summary table

| Feature | `interface` | `type` |
|---|---|---|
| Plain object shape | Yes | Yes |
| Declaration merging | **Yes** | No |
| Extending syntax | `extends` (eager compat check) | `&` intersection |
| Unions / primitives / tuples | No | **Yes** |
| Conditional / mapped types | No | **Yes** |
| `implements` in a class | Yes | Yes (non-union shapes) |
| Preserved name in errors | Usually yes | Sometimes expanded |
| Type-check performance at scale | Slightly better | Can be slower for complex intersections |

---

## Practical recommendation

- Use **`interface`** for public API contracts, class shapes, and anything that might need declaration merging (library/module augmentation).
- Use **`type`** for unions, intersections, mapped/conditional types, tuples, and utility types — anything `interface` structurally cannot express.
- For the exact case in the question (a plain object shape with no extension or merging needed), the choice is largely **stylistic**. Pick one and stay consistent; the TypeScript team's own codebase leans toward `interface` for object shapes.
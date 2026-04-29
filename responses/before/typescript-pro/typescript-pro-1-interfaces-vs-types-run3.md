<!-- before / typescript-pro / typescript-pro-1-interfaces-vs-types / run 3 -->

**Duration**: 81.7s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 81.69s > 60s

---
Here is the expert answer from the `typescript-pro` agent:

---

# `interface` vs `type` in TypeScript: A Definitive Guide

These two declarations look identical on the surface and are largely interchangeable for simple object shapes, but they represent fundamentally different concepts with meaningfully different capabilities.

---

## 1. The Conceptual Difference

**`interface`** declares a named contract — a structural shape that objects, classes, and other types can satisfy. It is a first-class TypeScript construct designed specifically for describing object shapes.

**`type`** (a type alias) is a *name for any type expression*. It is not a distinct type — it is an alias the compiler replaces with whatever type expression it points to. This is why error messages sometimes show the resolved type rather than the alias name.

> **Key distinction:** An `interface` *is* a type. A `type` alias *names* a type (which can be anything — a union, a tuple, a conditional type, etc.).

---

## 2. Unique Capabilities

### What `type` can do that `interface` cannot

**Union types**
```ts
type StringOrNumber = string | number;
type Result = "success" | "failure" | "pending";
// interface cannot express this
```

**Tuple types**
```ts
type RGB = [red: number, green: number, blue: number];
```

**Mapped types**
```ts
type Readonly<T> = { readonly [K in keyof T]: T[K] };
```

**Conditional types**
```ts
type Flatten<T> = T extends Array<infer Item> ? Item : T;
```

**Template literal types**
```ts
type Routes = `/users/${string}` | `/posts/${number}`;
```

**Aliasing primitives and functions**
```ts
type UserId = string;
type Predicate<T> = (value: T) => boolean;
```

### What `interface` can do that `type` cannot

**Declaration merging** — the most significant unique capability (see below).

---

## 3. Declaration Merging

This is the most important behavioral difference. TypeScript allows declaring the same `interface` name multiple times, merging them automatically:

```ts
interface Window { title: string; }
interface Window { sessionId: string; }

// TypeScript sees: { title: string; sessionId: string; }
```

**`type` aliases do not merge — they are an error:**
```ts
type Point = { x: number };
type Point = { y: number }; // ERROR: Duplicate identifier 'Point'
```

### Why this matters in practice

This enables **module augmentation** to extend third-party types you don't own:

```ts
declare module "express" {
  interface Request {
    user?: { id: string; roles: string[] };
  }
}
// Now req.user is fully typed in all route handlers
```

This pattern (used by Passport.js, Fastify plugins, etc.) is *only possible* with `interface`.

---

## 4. Extending and Compositing

**`interface` uses `extends`:**
```ts
interface Animal { name: string }
interface Dog extends Animal { breed: string }
interface C extends A, B { ... } // multiple inheritance supported
```

**`type` uses intersections (`&`):**
```ts
type Animal = { name: string };
type Dog = Animal & { breed: string };
```

### Critical semantic difference: conflict handling

```ts
// interface extends → compile-time ERROR on conflict (safe)
interface A { x: string }
interface B extends A { x: number } // ERROR: incompatible property 'x'

// type & → silently resolves to never (dangerous)
type A = { x: string };
type B = { x: number };
type C = A & B; // x becomes string & number = never — impossible to assign
```

`extends` catches conflicts early; `&` can silently produce unsatisfiable types.

---

## 5. Practical Guidance

### Prefer `interface` when:
- Defining public API surfaces for a library (consumers can augment via merging)
- Describing class contracts (`implements`)
- You want named types in error messages/hover tooltips
- You expect consumers to extend the shape

### Prefer `type` when:
- Unions and intersections involving non-object types
- Tuples, mapped types, conditional types, template literals
- Aliasing primitives for semantic clarity (`type UserId = string`)
- Complex generic type transformations

> **Pragmatic rule of thumb:** Use `interface` for object shapes that represent a contract or data model. Use `type` for everything else.

---

## 6. Edge Cases and Gotchas

**Performance:** Interfaces are cached by name after first check; complex recursive `type` aliases may be re-evaluated, causing slower type-checking in large codebases.

**Error message clarity:** Type aliases often cause TypeScript to inline the full expanded type in errors; interfaces display their name.

**Classes can't implement unions:**
```ts
type U = { a: string } | { b: number };
class Foo implements U { ... } // ERROR
```

**`interface` can't extend mapped types:**
```ts
type Mapped = { [K in "a" | "b"]: number };
interface Extended extends Mapped { } // ERROR — not statically known members
```

---

## Summary Table

| Feature | `interface` | `type` alias |
|---|---|---|
| Object shape definition | Yes | Yes |
| Union types | No | Yes |
| Tuples | No | Yes |
| Conditional / mapped types | No | Yes |
| Template literal types | No | Yes |
| Declaration merging | **Yes** | No |
| `extends` keyword | Yes | No (use `&`) |
| Conflict detection on extend | Compile error | Silently `never` |
| Module augmentation | **Yes** | No |
| Named in error messages | Yes | Sometimes inlined |

**Bottom line:** For plain object shapes the two are functionally equivalent day-to-day. The meaningful differences emerge when you need declaration merging/module augmentation (use `interface`) or when you need unions, tuples, or type-level computation (use `type`).
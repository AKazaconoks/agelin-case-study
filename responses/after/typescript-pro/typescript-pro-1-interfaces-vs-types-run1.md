<!-- after / typescript-pro / typescript-pro-1-interfaces-vs-types / run 1 -->

**Duration**: 59.5s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
## `interface` vs `type` in TypeScript — a practical guide

---

### 1. What they have in common

For the specific object-shape case in your question, they are nearly interchangeable. Both produce the same compiled output (nothing — types are erased), both are fully checked by the compiler, both support generics, and both are usable as type annotations, function parameter types, and return types.

```ts
// Both work identically here
function greet(x: X): string {
    return x.b.repeat(x.a);
}
```

Both also support extending other shapes (just with different syntax, covered below).

---

### 2. Key differences

#### Declaration merging — `interface` only

Interfaces with the same name in the same scope are automatically merged. Type aliases are not.

```ts
interface Window {
    myCustomProp: string;
}
// Works — augments the existing Window interface in lib.dom.d.ts

type Window = { myCustomProp: string }; // Error: Duplicate identifier 'Window'
```

This is why augmenting ambient declarations (e.g. `Express.Request`, `NodeJS.ProcessEnv`) always requires `interface`, not `type`.

#### Extension syntax

Interfaces use `extends`; type aliases use intersection (`&`).

```ts
interface Animal { name: string }
interface Dog extends Animal { breed: string }   // interface approach

type Animal = { name: string }
type Dog = Animal & { breed: string }             // type alias approach
```

They behave similarly but are not identical. With `extends`, TypeScript checks for conflicting property types at the point of declaration and gives you a clear error. With `&`, conflicting property types silently collapse to `never`.

```ts
interface A { x: number }
interface B extends A { x: string }  // Error: Types of property 'x' are incompatible

type A = { x: number }
type B = A & { x: string }           // No error here — B['x'] is 'never'
```

#### What only `type` can express

Type aliases can describe anything, not just object shapes:

```ts
// Union types
type StringOrNumber = string | number;

// Tuple types
type Point = [number, number];

// Mapped types
type Readonly<T> = { readonly [K in keyof T]: T[K] };

// Conditional types
type NonNullable<T> = T extends null | undefined ? never : T;

// Template literal types
type EventName = `on${Capitalize<string>}`;

// Primitive aliases
type ID = string;
```

Interfaces cannot represent unions, tuples, primitives, or conditional/mapped types directly — an interface must describe an object shape.

#### What only `interface` can express

Only interfaces support **declaration merging**, which is essential for module augmentation:

```ts
// Module augmentation — only works with interface
declare module 'express' {
    interface Request {
        user?: AuthenticatedUser;
    }
}
```

#### Performance note (rarely matters in practice)

The TypeScript team has noted that interfaces are slightly faster to check in very large codebases because they produce a named, flat type the checker can cache. Intersections (`&`) force recomputation on every use. Almost never relevant for application code, but worth knowing for public libraries with deeply nested intersections.

---

### 3. Which to prefer and when

| Situation | Use |
|---|---|
| Defining the shape of an object, class, or public API | `interface` |
| Augmenting a third-party or ambient type | `interface` (required) |
| Unions, tuples, primitives, mapped/conditional types | `type` (required) |
| Composing existing types with `&` or `\|` | `type` |
| Anything you want to be extendable by downstream consumers | `interface` |

The TypeScript handbook's own recommendation: **use `interface` until you need a feature that requires `type`**. This gives consumers the option to extend your types via declaration merging if needed.

---

### 4. Edge cases and gotchas

**Conflicting properties.** `extends` catches conflicts at declaration time; `&` silently produces `never`:
```ts
interface A { x: number }
interface B extends A { x: string }  // Error immediately

type A = { x: number }
type B = A & { x: string }           // B['x'] is 'never' — silent footgun
```

**Computed/dynamic property shapes.** Only type aliases (via mapped types) can express these:
```ts
type Keys = 'a' | 'b' | 'c';
type Flags = { [K in Keys]: boolean };   // fine
interface Flags { [K in Keys]: boolean } // Error
```

**`implements` on a class.** A class can `implements` both an `interface` and an object-shape `type` alias — no behavioral difference.

---

### Bottom line

For your specific example, the two declarations are functionally equivalent. The rule of thumb: **default to `interface` for object shapes; reach for `type` the moment you need unions, intersections of non-object things, tuples, or mapped/conditional types.**
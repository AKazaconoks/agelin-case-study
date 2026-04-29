<!-- after / typescript-pro / typescript-pro-5-strongly-typed-function-parameters / run 3 -->

**Duration**: 48.3s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
## TypeScript Type-Safe Function Parameters ("Delegates")

Yes — TypeScript has first-class syntax for typed function signatures. You do not need the `Function` type, which is essentially `any` for callables.

---

### 1. Inline function signature as a parameter

Replace `Function` with an inline call signature:

```ts
class Foo {
  save(callback: (result: number) => void): void {
    const result: number = 42;
    callback(result);
  }
}

const foo = new Foo();

// Error: Argument of type '(result: string) => void' is not assignable
//        to parameter of type '(result: number) => void'.
const callback = (result: string): void => {
  alert(result);
};

foo.save(callback); // compile error — caught at the call site
```

The compiler now rejects the mismatched callback.

---

### 2. Named `type` alias — the TypeScript equivalent of a .NET delegate

Extract the signature into a reusable `type` alias. This is the idiomatic delegate pattern:

```ts
// Declare once, reuse everywhere — analogous to a .NET delegate
type SaveCallback = (result: number) => void;

class Foo {
  save(callback: SaveCallback): void {
    const result: number = 42;
    callback(result);
  }
}

// OK
const good: SaveCallback = (result: number) => console.log(result);

// Error: Type 'string' is not assignable to type 'number'
const bad: SaveCallback = (result: string) => console.log(result);
```

You can also use an `interface` with a call signature if you need an extendable contract:

```ts
interface SaveCallback {
  (result: number): void;
}
```

Both are structurally equivalent; `type` is more concise for simple delegates.

---

### 3. Generic callbacks

When the result type varies by use case, make the callback generic:

```ts
type Callback<T> = (result: T) => void;

class Repository<T> {
  find(id: string, callback: Callback<T>): void { /* ... */ }
}
```

---

### 4. Return-type safety

The return type is part of the signature and is enforced the same way:

```ts
type Predicate<T> = (value: T) => boolean;

function filter<T>(items: T[], test: Predicate<T>): T[] {
  return items.filter(test);
}

filter([1, 2, 3], (n) => n > 1);       // OK
filter([1, 2, 3], (n) => 'yes');        // Error: string not assignable to boolean
```

---

### 5. Key caveat — method vs. property syntax under `--strictFunctionTypes`

With `"strict": true` in `tsconfig.json`, TypeScript checks function-typed **properties** contravariantly (safe), but uses **bivariant** checking for method shorthand (less safe for legacy reasons):

```ts
interface Handler {
  handle(n: number): void;        // method shorthand — bivariant (less safe)
}
interface Handler2 {
  handle: (n: number) => void;    // property arrow — contravariant (safer)
}
```

Always prefer the `property: (arg: T) => R` form and keep `"strict": true`.

---

### Summary

| Pattern | Syntax | Use case |
|---|---|---|
| Inline signature | `(x: number) => void` | one-off parameter |
| `type` alias | `type Cb = (x: number) => void` | reusable delegate |
| `interface` call sig | `interface Cb { (x: number): void }` | extendable contract |
| Generic | `type Cb<T> = (x: T) => void` | result type varies |

Treat `Function` the same as `any` — it opts you out of all parameter and return-type checking. Replacing it with an explicit call signature is the correct fix in every case.
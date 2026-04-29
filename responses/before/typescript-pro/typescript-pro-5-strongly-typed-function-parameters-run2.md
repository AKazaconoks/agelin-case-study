<!-- before / typescript-pro / typescript-pro-5-strongly-typed-function-parameters / run 2 -->

**Duration**: 42.8s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the answer from the TypeScript expert:

---

Yes, TypeScript has a first-class equivalent to .NET delegates. The bare `Function` type throws away all type information and should be treated as an anti-pattern in the same way `any` is. Here is the full picture.

---

## 1. Inline function type syntax

The simplest fix is to replace `Function` with an inline signature directly in the parameter list:

```ts
class Foo {
    save(callback: (result: number) => void): void {
        const result: number = 42;
        callback(result); // type-safe: compiler knows callback takes a number
    }
}

const foo = new Foo();

// Error: Argument of type '(result: string) => void' is not assignable to
//        parameter of type '(result: number) => void'.
const callback = (result: string): void => {
    alert(result);
};

foo.save(callback); // compile-time error — exactly what you want
```

The syntax `(paramName: ParamType) => ReturnType` is the function type literal. The parameter name (`result`) is optional in the type position but improves readability.

---

## 2. A `type` alias as a reusable delegate

When the same signature appears in multiple places, pull it into a `type` alias. This is the direct TypeScript equivalent of a .NET delegate:

```ts
// Declare once, reuse everywhere — just like a .NET delegate
type SaveCallback = (result: number) => void;

class Foo {
    save(callback: SaveCallback): void {
        const result: number = 42;
        callback(result);
    }
}

const foo = new Foo();

const goodCallback: SaveCallback = (result: number): void => {
    console.log(result); // result is number — fully typed
};

foo.save(goodCallback); // OK

const badCallback = (result: string): void => {
    alert(result);
};

foo.save(badCallback); // Error: string is not assignable to number
```

An `interface` can express the same contract using a call signature, which is useful when you also want to attach properties to the function object:

```ts
interface SaveCallback {
    (result: number): void;
    displayName?: string; // callable AND has properties
}
```

---

## 3. Generic callbacks — scaling the pattern

When the result type varies across call sites, use a generic type parameter so the compiler infers the concrete type at each usage:

```ts
// Generic "delegate" — T is inferred at the call site
type Callback<T> = (result: T) => void;

class Repository<T> {
    findById(id: number, callback: Callback<T>): void {
        const item = {} as T;
        callback(item); // T flows through correctly
    }
}

// Concrete usage — compiler infers string from the callback's parameter
const repo = new Repository<string>();
repo.findById(1, (result: string) => console.log(result.toUpperCase()));
```

---

## 4. Why `Function` should be avoided

The bare `Function` type is structurally equivalent to `(...args: any[]) => any`. It disables all parameter and return-type checking and prevents the compiler from inferring anything at the call site. TypeScript's official documentation explicitly recommends against it.

If you genuinely need to accept any callable, use the minimal safe signature instead:

```ts
// Prefer this over bare `Function`
type AnyCallback = (...args: unknown[]) => unknown;
```

---

## Quick reference

| Goal | TypeScript syntax |
|---|---|
| One-off callback type | `(result: number) => void` |
| Reusable delegate alias | `type SaveCallback = (result: number) => void` |
| Interface with call signature | `interface SaveCallback { (result: number): void }` |
| Generic delegate | `type Callback<T> = (result: T) => void` |
| Safe "any callable" fallback | `(...args: unknown[]) => unknown` |
| **Avoid** | `Function` |
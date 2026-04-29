<!-- after / typescript-pro / typescript-pro-5-strongly-typed-function-parameters / run 1 -->

**Duration**: 33.0s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Yes, TypeScript has a clean, first-class syntax for typed function parameters. The `Function` type is essentially an untyped escape hatch — here is how to do it properly.

---

## 1. Inline function type annotation

Instead of `Function`, write the full signature inline: `(param: Type) => ReturnType`.

```typescript
class Foo {
    save(callback: (result: number) => void): void {
        const result: number = 42;
        callback(result); // compiler now enforces the signature
    }
}
```

Now this correctly produces a compile-time error:

```typescript
const callback = (result: string): void => {
    alert(result);
};

foo.save(callback);
// Error: Argument of type '(result: string) => void' is not assignable
//        to parameter of type '(result: number) => void'.
```

---

## 2. Reusable type alias — the TypeScript equivalent of a .NET delegate

Use a `type` alias to name the function signature once and reference it everywhere, exactly as you would a C# `delegate` or `Action<T>`.

```typescript
// Declaration — analogous to: delegate void SaveCallback(int result);
type SaveCallback = (result: number) => void;

class Foo {
    save(callback: SaveCallback): void {
        const result: number = 42;
        callback(result);
    }
}
```

You can export `SaveCallback` and share it across modules, just like a named delegate type.

---

## 3. Corrected, fully type-safe version of the original class

```typescript
type SaveCallback = (result: number) => void;

class Foo {
    save(callback: SaveCallback): void {
        const result: number = 42;
        callback(result);
    }
}

const foo = new Foo();

// Correct — parameter matches the declared type
const goodCallback: SaveCallback = (result: number): void => {
    console.log(result);
};
foo.save(goodCallback); // OK

// Wrong — compiler rejects this
const badCallback = (result: string): void => {
    console.log(result);
};
foo.save(badCallback);
// Error: Argument of type '(result: string) => void' is not assignable
//        to parameter of type 'SaveCallback'.
```

---

## 4. Bonus: generics make the pattern scale

If the type of the result is not fixed, make `save` generic. The callback type is then inferred from the type argument, and the constraint is still fully enforced.

```typescript
class Foo {
    save<T>(value: T, callback: (result: T) => void): void {
        callback(value);
    }
}

const foo = new Foo();

foo.save(42, (result: number) => console.log(result));       // OK
foo.save('hello', (result: string) => console.log(result));  // OK

foo.save(42, (result: string) => console.log(result));
// Error: Argument of type '(result: string) => void' is not assignable
//        to parameter of type '(result: number) => void'.
```

TypeScript infers `T = number` from the first argument and then checks that the callback matches — no extra annotation needed at the call site.

---

## Summary

| Goal | Syntax |
|---|---|
| Inline typed callback | `callback: (x: number) => void` |
| Reusable named type (delegate) | `type SaveCallback = (result: number) => void` |
| Generic, type-inferred callback | `save<T>(value: T, callback: (result: T) => void)` |

Avoid `Function` entirely — it opts out of all parameter and return-type checking. The `(param: Type) => ReturnType` form gives you the same compile-time safety you get from .NET delegates.
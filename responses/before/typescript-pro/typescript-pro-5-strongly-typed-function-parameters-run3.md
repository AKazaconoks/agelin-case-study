<!-- before / typescript-pro / typescript-pro-5-strongly-typed-function-parameters / run 3 -->

**Duration**: 47.8s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here's the answer from the TypeScript Pro agent:

---

## Why `Function` Is Unsafe

`Function` tells the compiler only that a value is callable — no constraints on parameter types, count, or return type. Treat it like `any`: a last resort, not a default.

---

## Approach 1 — Inline Function Type Syntax

Replace `Function` with an inline signature directly in the parameter:

```typescript
class Foo {
  save(callback: (result: number) => void): void {
    const result: number = 42;
    callback(result);
  }
}

const foo = new Foo();

// Compile-time error — string is not assignable to number
const badCallback = (result: string): void => { alert(result); };
// foo.save(badCallback); // Error!

// Correct usage
const goodCallback = (result: number): void => { console.log(result); };
foo.save(goodCallback); // OK
```

The syntax is `(paramName: ParamType) => ReturnType`. The parameter name is optional and purely documentary.

---

## Approach 2 — `type` Alias (the Direct .NET Delegate Equivalent)

Extract a named `type` alias — this is the closest equivalent to a .NET `delegate`:

```typescript
// Equivalent to: delegate void SaveCallback(number result);
type SaveCallback = (result: number) => void;

class Foo {
  save(callback: SaveCallback): void {
    const result: number = 42;
    callback(result);
  }
}

const onSave: SaveCallback = (result) => {
  // `result` inferred as `number` automatically
  console.log(`Saved, result was: ${result}`);
};

foo.save(onSave); // OK
```

Named aliases appear clearly in IDE tooltips and error messages, and are reusable anywhere the same contract is needed.

---

## Approach 3 — Generics for Maximum Flexibility

When the payload type should vary by caller (repositories, event emitters, utilities):

```typescript
type Callback<T> = (result: T) => void;

class Repository<T> {
  private data: T[] = [];

  save(item: T, callback: Callback<T>): void {
    this.data.push(item);
    callback(item);
  }
}

interface User { id: number; name: string; }

const userRepo = new Repository<User>();
userRepo.save({ id: 1, name: "Alice" }, (savedUser) => {
  // `savedUser` inferred as `User` — full autocomplete, no annotations needed
  console.log(savedUser.name.toUpperCase());
});
```

---

## Quick Reference

| Approach | When to Use |
|---|---|
| Inline `(x: T) => R` | One-off callbacks local to a single method |
| `type Alias = (x: T) => R` | Reused across multiple sites; the .NET delegate equivalent |
| `type Alias<T> = (x: T) => R` | Utilities where payload type varies by caller |
| `Function` | Avoid — no type safety, no inference, no autocomplete |

---

## Recommended `tsconfig.json` Settings

```json
{
  "compilerOptions": {
    "strict": true,
    "noImplicitAny": true,
    "strictFunctionTypes": true
  }
}
```

`strictFunctionTypes` is especially relevant: it enforces **contravariant** checking of function parameters, catching a class of subtle callback-compatibility bugs that even typed signatures might otherwise miss.
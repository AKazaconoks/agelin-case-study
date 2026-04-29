<!-- after / typescript-pro / typescript-pro-5-strongly-typed-function-parameters / run 2 -->

**Duration**: 38.0s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Yes, TypeScript has full support for typed function parameters — no `Function` escape hatch needed. Here are the four patterns you will reach for in practice.

---

## 1. Inline function type syntax

The simplest form. Declare the parameter's type directly in the signature:

```typescript
class Foo {
    save(callback: (result: number) => void): void {
        const result = 42;
        callback(result);
    }
}

const foo = new Foo();

// Compile error: Argument of type '(result: string) => void' is not assignable
// to parameter of type '(result: number) => void'.
const callback = (result: string): void => {
    alert(result);
};
foo.save(callback); // tsc catches this
```

The compiler will now reject any callback whose parameter type is incompatible with `number`.

---

## 2. Type alias (closest equivalent to a .NET delegate)

When the same function shape is used in multiple places, pull it into a named `type`. This is the direct TypeScript analogue of a .NET delegate declaration:

```typescript
// .NET: delegate void SaveCallback(int result);
type SaveCallback = (result: number) => void;

class Foo {
    save(callback: SaveCallback): void {
        const result = 42;
        callback(result);
    }
}

// Reuse the alias wherever you need it
function logResult(callback: SaveCallback): void {
    callback(100);
}
```

You can also type callbacks that return a value:

```typescript
type Transform = (input: string) => number;

const parse: Transform = (s) => parseInt(s, 10);
```

---

## 3. Interface with a call signature

Interfaces can describe callable shapes too. Useful when the callable also carries properties:

```typescript
interface SaveCallback {
    (result: number): void;
    description?: string; // optional extra property
}

class Foo {
    save(callback: SaveCallback): void {
        callback(42);
    }
}

const cb: SaveCallback = (result) => console.log(result);
cb.description = "logs the save result";
new Foo().save(cb);
```

For plain callbacks with no extra properties, `type` aliases are terser and more idiomatic.

---

## 4. Generic callbacks for extra flexibility

When the result type should not be hard-coded:

```typescript
class Repository<T> {
    save(entity: T, callback: (result: T) => void): void {
        callback(entity);
    }
}

interface User { id: number; name: string; }

const repo = new Repository<User>();
repo.save({ id: 1, name: "Alice" }, (user) => {
    console.log(user.name); // 'user' is inferred as User, fully typed
});
```

---

## Comparison with .NET delegates

| .NET | TypeScript |
|---|---|
| `delegate void SaveCallback(int result)` | `type SaveCallback = (result: number) => void` |
| `delegate TOut Transform<TIn, TOut>(TIn input)` | `type Transform<TIn, TOut> = (input: TIn) => TOut` |
| `Func<int, string>` | `(n: number) => string` |
| `Action<int>` | `(n: number) => void` |
| `Predicate<T>` | `(item: T) => boolean` |
| Multicast delegate | Not built-in; use an array of callbacks |

The main conceptual difference: TypeScript uses **structural typing**, so any function with a compatible signature satisfies the type — you don't need an explicit `implements` or delegate wrapping like in C#.

One important note: enable `"strictFunctionTypes": true` (included in `"strict": true`) so TypeScript uses **strict contravariance** on function-typed parameters. Under strict mode, the original example's type mismatch — passing `(result: string) => void` where `(result: number) => void` is expected — is correctly rejected at compile time.

---

**Bottom line**: use an inline `(param: Type) => ReturnType` for one-off callbacks; lift it to a `type` alias when the shape is shared across multiple call sites. That covers 95% of real-world delegate-equivalent use cases.
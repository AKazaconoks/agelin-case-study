<!-- before / typescript-pro / typescript-pro-5-strongly-typed-function-parameters / run 1 -->

**Duration**: 53.5s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Yes, TypeScript has excellent first-class support for type-safe function parameters. The `Function` type is essentially an escape hatch (similar to `any` but for callables) and should be avoided. Here is a thorough breakdown of all the idiomatic approaches.

---

## 1. Inline Function Type Expression (most common)

The simplest approach is to write the function's type inline at the parameter site:

```typescript
class Foo {
    save(callback: (result: number) => void): void {
        const result: number = 42;
        callback(result); // type-safe: callback MUST accept a number
    }
}

const foo = new Foo();

// Compile error: Argument of type '(result: string) => void' is not
// assignable to parameter of type '(result: number) => void'.
const callback = (result: string): void => {
    alert(result);
};
foo.save(callback); // caught at compile time
```

The syntax `(paramName: ParamType) => ReturnType` is a **function type expression**. The parameter name is optional and purely documentary — only the type matters for assignability checking.

---

## 2. Named Type Alias — The Closest Equivalent to a .NET Delegate

A `type` alias gives the function signature a reusable name, which is essentially what a .NET `delegate` does:

```typescript
// Equivalent of: public delegate void SaveCallback(int result);
type SaveCallback = (result: number) => void;

class Foo {
    save(callback: SaveCallback): void {
        const result: number = 42;
        callback(result);
    }
}

const foo = new Foo();

// Compile error — and now the error message names "SaveCallback",
// making diagnostics much clearer in large codebases.
const callback = (result: string): void => {
    alert(result);
};
foo.save(callback);
```

**When to prefer this:** Whenever the same callback shape appears in more than one place, or when you want the type to appear in error messages and documentation by name. This is the direct TypeScript analogue of a .NET delegate declaration.

---

## 3. Interface with a Call Signature

An `interface` can also describe a callable type. This integrates naturally with interface-heavy architectures and supports declaration merging:

```typescript
interface SaveCallback {
    (result: number): void;
}

class Foo {
    save(callback: SaveCallback): void {
        const result: number = 42;
        callback(result);
    }
}
```

Interfaces with call signatures also let you attach additional properties to the callable:

```typescript
interface SaveCallback {
    (result: number): void;
    description: string; // functions are objects; they can carry properties
}
```

**When to prefer this:** When the callable needs associated metadata, or when you need declaration merging.

---

## 4. Generic Callback Patterns

When the callback's parameter type is not known ahead of time, generics keep everything type-safe:

```typescript
type SaveCallback<T> = (result: T) => void;

class Foo {
    save<T>(value: T, callback: SaveCallback<T>): void {
        callback(value);
    }
}

const foo = new Foo();
foo.save(42, (result) => {
    // result is inferred as `number` — no annotation needed at the call site
    console.log(result.toFixed(2));
});

// Compile error: 'string' is not assignable to 'number'
foo.save(42, (result: string) => alert(result));
```

**When to prefer this:** For utility classes or data-access layers where the concrete type is provided by the caller.

---

## Quick Decision Guide

| Scenario | Recommended Approach |
|---|---|
| One-off, single-use callback | Inline function type expression |
| Reused callback shape across the codebase | Named `type` alias |
| Callback needs associated properties or declaration merging | `interface` with call signature |
| Callback type depends on caller-provided type | Generic callback (`Callback<T>`) |

---

**Key takeaway:** Never use the bare `Function` type for the same reason you never use `any` for data — you lose all compiler assistance. TypeScript's structural type system means any function that satisfies the declared signature is accepted automatically, giving you .NET-delegate-level safety with nothing more than a type annotation.
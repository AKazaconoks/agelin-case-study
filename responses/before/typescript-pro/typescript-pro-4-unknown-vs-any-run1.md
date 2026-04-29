<!-- before / typescript-pro / typescript-pro-4-unknown-vs-any / run 1 -->

**Duration**: 81.4s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 81.44s > 60s

---
Here is the answer from the `typescript-pro` agent:

---

## `unknown` vs `any` in TypeScript: The Definitive Guide

These two types are often confused because they both represent "I don't know what this is yet," but they differ in a fundamental way: **`any` disables the type checker, while `unknown` defers it.**

---

### 1. The Conceptual Difference

Think of them through the lens of obligation:

- **`any`** is a promise to the compiler saying *"Trust me, I know what I'm doing."* The compiler steps aside entirely. You can read properties, call it as a function, assign it anywhere — no questions asked.
- **`unknown`** is the compiler saying *"I'll accept this value, but you must prove what it is before using it."* It is the type-safe counterpart to `any`.

| Operation | `any` | `unknown` |
|---|---|---|
| Assign anything to it | Yes | Yes |
| Assign it to another typed variable | Yes | No (without narrowing) |
| Access properties on it | Yes | No (without narrowing) |
| Call it as a function | Yes | No (without narrowing) |
| Passes strict type checking | No | Yes |

---

### 2. Code Examples

#### The Core Behavioral Difference

```typescript
// --- any: the type checker goes silent ---
function processAny(value: any): void {
  console.log(value.someProperty);      // compiles, may throw at runtime
  value.nonExistentMethod();            // compiles, no warning
  const num: number = value;            // assignable to anything
}

// --- unknown: the type checker stays engaged ---
function processUnknown(value: unknown): void {
  console.log(value.someProperty);     // TS2571 — Error: Object is of type 'unknown'
  value.nonExistentMethod();           // TS2571
  const num: number = value;           // TS2322
}
```

#### Type Narrowing: The Required Step for `unknown`

```typescript
function handleInput(input: unknown): string {
  // 1. typeof guard — works for primitives
  if (typeof input === "string") {
    return input.toUpperCase(); // narrowed to `string`
  }

  // 2. instanceof guard — works for classes
  if (input instanceof Error) {
    return input.message; // narrowed to `Error`
  }

  // 3. Array.isArray
  if (Array.isArray(input)) {
    return input.join(", "); // narrowed to `any[]`
  }

  if (typeof input === "number") {
    return input.toFixed(2);
  }

  return "unrecognized input";
}
```

#### Type Guards for Complex Object Shapes

```typescript
interface ApiUser {
  id: number;
  name: string;
  email: string;
}

function isApiUser(value: unknown): value is ApiUser {
  return (
    typeof value === "object" &&
    value !== null &&
    "id" in value &&
    "name" in value &&
    "email" in value &&
    typeof (value as Record<string, unknown>).id === "number" &&
    typeof (value as Record<string, unknown>).name === "string" &&
    typeof (value as Record<string, unknown>).email === "string"
  );
}

async function fetchUser(id: number): Promise<ApiUser> {
  const response = await fetch(`/api/users/${id}`);
  const data: unknown = await response.json(); // widen from `any` to `unknown`

  if (isApiUser(data)) {
    return data; // narrowed to ApiUser
  }
  throw new TypeError("API returned unexpected shape");
}
```

#### The Classic `catch` Block

In TypeScript 4.4+ with `strict`, caught errors are `unknown` by default — because *anything* can be thrown in JavaScript:

```typescript
// GOOD: forces safe handling
function parseJson(raw: string): unknown {
  try {
    return JSON.parse(raw) as unknown;
  } catch (error: unknown) {
    if (error instanceof Error) {
      throw new Error(`JSON parse failed: ${error.message}`);
    }
    throw new Error(`JSON parse failed with unknown error: ${String(error)}`);
  }
}
```

#### Type Algebra Differences

```typescript
// unknown in intersections collapses correctly
type A = unknown & string;  // string
type B = unknown & number;  // number

// unknown in unions stays unknown
type F = unknown | string;  // unknown

// any is infectious and wins everywhere
type E = any & unknown;     // any — dangerous
type G = any | string;      // any
```

---

### 3. When to Use Each

**Prefer `unknown`:**
- Parsing external data (JSON from APIs, `localStorage`, file uploads)
- Generic error handling in `catch` blocks
- Function parameters that accept arbitrary input
- Library/module boundaries where the shape must be validated by the caller

**`any` may be justified:**
- Incremental migration of a large JS codebase (use it as temporary scaffolding)
- Interfacing with truly untyped third-party libraries with no `@types/*` package
- Advanced generic code where an intermediate cast is unavoidable — isolate it and document it

> **Rule of thumb:** If you're reaching for `any` because the compiler is complaining and you don't know why, reach for `unknown` instead — the narrowing requirement will point you to the correct fix.

---

### 4. Safety Implications

`any` creates a hole in the type system that **propagates silently**. `unknown` **quarantines** the unsafety at a single point and forces explicit resolution:

```typescript
// any spreads invisibly
function getValueAny(): any { return { id: 1 }; }
const result = getValueAny();
result.name.toUpperCase(); // compiles, throws at runtime — no warning

// unknown does not spread
function getValueUnknown(): unknown { return { id: 1 }; }
const safeResult = getValueUnknown();
safeResult.name.toUpperCase(); // TS2571 — caught at compile time
```

**Recommended compiler settings:**

```json
{
  "compilerOptions": {
    "strict": true,
    "useUnknownInCatchVariables": true  // default under strict in TS 4.4+
  }
}
```

---

**Bottom line:** Use `unknown` whenever you genuinely don't know the shape of a value but want your code to remain type-safe. It is `any` with guardrails — zero runtime cost, but compile-time proof that every consumer has validated the value before using it.
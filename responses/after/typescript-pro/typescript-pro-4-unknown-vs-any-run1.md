<!-- after / typescript-pro / typescript-pro-4-unknown-vs-any / run 1 -->

**Duration**: 48.2s
**Strict pass**: false
**Timed out**: false
**Failure reason**: assertion failed

---
Here is the answer from the `typescript-pro` agent:

---

## `unknown` vs `any` in TypeScript

The core distinction is **who bears the burden of proof**. With `any`, the compiler trusts you unconditionally and stops type-checking entirely. With `unknown`, the compiler demands that you prove what a value is before you use it. Both accept any value on assignment; the difference is entirely in what you can _do_ with the value afterward.

---

### 1. Assignability

Both act as a "top type" on the receiving end — every type is assignable _to_ them.

```typescript
// Every type is assignable TO both unknown and any
const a: unknown = 42;
const b: unknown = "hello";
const c: unknown = { nested: true };

const e: any = 42;
const f: any = "hello";
```

The difference appears when you assign _from_ them to something more specific:

```typescript
declare const u: unknown;
declare const a: any;

// any: compiler lets you assign anywhere, no questions asked
const n1: number = a;    // OK
const s1: string = a;    // OK

// unknown: only assignable to unknown or any — you must narrow first
const n2: number = u;    // Error: Type 'unknown' is not assignable to type 'number'
const s2: string = u;    // Error: Type 'unknown' is not assignable to type 'string'
```

---

### 2. Operations allowed without narrowing

`any` silences the type-checker completely. `unknown` forbids all operations until you prove the type.

```typescript
declare const u: unknown;
declare const a: any;

// any: no complaints from the compiler
console.log(a.foo.bar.baz);   // OK at compile time (crashes at runtime if wrong)
a();                           // OK
a[0];                          // OK

// unknown: every operation is an error until narrowed
console.log(u.foo);   // Error: Object is of type 'unknown'
u();                  // Error: Object is of type 'unknown'
u[0];                 // Error: Object is of type 'unknown'
```

---

### 3. Narrowing `unknown` to a usable type

Standard patterns — `typeof`, `instanceof`, type guards — all work correctly:

```typescript
function process(value: unknown): string {
  if (typeof value === "string") {
    return value.toUpperCase(); // value: string here
  }
  if (value instanceof Date) {
    return value.toISOString(); // value: Date here
  }
  if (typeof value === "number" && Number.isFinite(value)) {
    return value.toFixed(2);   // value: number here
  }
  return String(value);
}
```

User-defined type predicates give you reusable narrowing:

```typescript
interface User { id: number; name: string; }

function isUser(value: unknown): value is User {
  return (
    typeof value === "object" && value !== null &&
    typeof (value as Record<string, unknown>).id === "number" &&
    typeof (value as Record<string, unknown>).name === "string"
  );
}

function greet(value: unknown): string {
  if (isUser(value)) {
    return `Hello, ${value.name}`; // value: User here
  }
  return "Hello, stranger";
}
```

---

### 4. Safe error handling (the biggest practical win)

Under `strict: true` (TypeScript 4.4+, via `useUnknownInCatchVariables`), caught errors are `unknown` by default — which is correct, since a thrown value can be absolutely anything:

```typescript
// Bad: any gives false confidence
try {
  JSON.parse(rawInput);
} catch (err: any) {
  console.log(err.message); // compiles, but crashes if err isn't an Error
}

// Good: unknown forces honesty
try {
  JSON.parse(rawInput);
} catch (err: unknown) {
  if (err instanceof Error) {
    console.log(err.message); // safe
  } else {
    console.log("Unknown error:", String(err));
  }
}
```

---

### 5. Practical decision guide

| Situation | Prefer |
|---|---|
| Dynamic value you will narrow before use | `unknown` |
| `JSON.parse` / external API responses | `unknown` |
| `catch`-block error values | `unknown` (default under `strict`) |
| Writing a generic function | `T` with a constraint |
| Migrating a JS file to TS incrementally | `any` temporarily, with a comment |
| Third-party lib with no types | `any` with a `// TODO: add types` comment |

**The rule of thumb:** reach for `unknown` whenever you want to say "I don't know what this is _yet_." Reach for `any` only when you actively want to opt out of the type system — and leave a comment explaining why.

---

### 6. Enable enforcement via `tsconfig.json`

```json
{
  "compilerOptions": {
    "strict": true
  }
}
```

`strict: true` includes `useUnknownInCatchVariables: true` (TypeScript 4.4+), which automatically types caught exceptions as `unknown`. This is the single most impactful setting for enforcing `unknown`-over-`any` at scale.
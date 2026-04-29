<!-- after / typescript-pro / typescript-pro-4-unknown-vs-any / run 2 -->

**Duration**: 43.1s
**Strict pass**: false
**Timed out**: false
**Failure reason**: assertion failed

---
## `unknown` vs `any` in TypeScript

### The core difference in one sentence

`any` opts out of type checking entirely; `unknown` is the type-safe counterpart — it forces you to prove what the value is before you use it.

---

### `any`: the escape hatch

When you assign a value the type `any`, the compiler stops tracking it. You can read any property, call it as a function, assign it to anything — no errors, no checks.

```ts
const val: any = Math.random() > 0.5 ? "hello" : 42;

// All of these compile without error:
val.toUpperCase();         // might crash at runtime if val is 42
val.nonExistentMethod();   // also fine as far as the compiler cares
val();                     // treating it as a function — no error
const x: number = val;     // assignable to any other type
```

The compiler has no idea what `val` actually is, and it doesn't try to find out.

---

### `unknown`: type-safe top type

`unknown` is the top type — every value is assignable *to* `unknown`, just like `any`. The difference is what you can do *with* it afterward: almost nothing, until you narrow it.

```ts
const val: unknown = Math.random() > 0.5 ? "hello" : 42;

// These are all compile errors:
val.toUpperCase();         // Error: Object is of type 'unknown'
val();                     // Error: Object is of type 'unknown'
const x: number = val;    // Error: Type 'unknown' is not assignable to type 'number'
```

To actually use the value, you must narrow it first:

```ts
if (typeof val === "string") {
  console.log(val.toUpperCase());  // OK — compiler knows it's a string here
}

if (typeof val === "number") {
  console.log(val.toFixed(2));     // OK
}
```

---

### Assignability summary

| Assignment direction | `any` | `unknown` |
|---|---|---|
| Anything assignable to it | Yes | Yes |
| Assignable to anything else | Yes | No (only to `unknown` / `any`) |
| Members accessible without narrowing | Yes | No |

```ts
let a: any;
let u: unknown;
let n: number;

n = a;  // OK  — any is assignable to number
n = u;  // Error — unknown is NOT assignable to number without a check
a = u;  // OK  — assigning to any is always fine
u = n;  // OK  — everything is assignable to unknown
```

---

### Practical examples

**1. Parsing untrusted data (JSON, API responses, user input)**

```ts
function parseConfig(raw: string): unknown {
  return JSON.parse(raw); // returns unknown — caller must validate
}

const config = parseConfig('{"port": 3000}');

if (
  typeof config === "object" &&
  config !== null &&
  "port" in config &&
  typeof (config as { port: unknown }).port === "number"
) {
  const port = (config as { port: number }).port;
  console.log(`Listening on ${port}`);
}
```

**2. Error handling in `catch` blocks**

Since TypeScript 4.0 you can annotate caught errors as `unknown` (and from 4.4 onward `useUnknownInCatchVariables` makes it the default in strict mode):

```ts
try {
  JSON.parse("not json");
} catch (err: unknown) {
  if (err instanceof Error) {
    console.error(err.message); // OK
  } else {
    console.error("Unknown error:", String(err));
  }
}
```

Compare to the old `any` style where `err.message` compiles even if `err` is a string.

**3. Type guards — the canonical narrowing pattern**

```ts
interface ApiUser {
  id: number;
  name: string;
}

function isApiUser(val: unknown): val is ApiUser {
  return (
    typeof val === "object" &&
    val !== null &&
    typeof (val as ApiUser).id === "number" &&
    typeof (val as ApiUser).name === "string"
  );
}

async function fetchUser(id: number): Promise<ApiUser> {
  const res = await fetch(`/api/users/${id}`);
  const body: unknown = await res.json();

  if (!isApiUser(body)) {
    throw new Error(`Unexpected shape from /api/users/${id}`);
  }

  return body; // narrowed to ApiUser here
}
```

---

### When to use which

Use **`unknown`** when:
- The value genuinely could be anything (JSON parsing, `catch` blocks, message passing, plugin APIs).
- You want the compiler to remind callers they must validate before use.
- You're writing a library and don't want to expose an `any`-shaped API.

Use **`any`** when:
- Migrating a large JS codebase incrementally and need to unblock compilation temporarily.
- Writing a low-level type utility where the imprecision is intentional.
- A third-party library has incomplete typings and you need an escape hatch for one specific call site.

Even then, keep `any` as local as possible — assign into a typed variable the moment you know the shape.

---

### Quick mental model

> `any` says "trust me, I know what this is — stop asking."
> `unknown` says "I don't know what this is yet — remind me to check."
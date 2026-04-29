<!-- before / typescript-pro / typescript-pro-4-unknown-vs-any / run 3 -->

**Duration**: 73.6s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 73.60s > 60s

---
Here's the full answer from the `typescript-pro` agent:

---

## `unknown` vs `any` in TypeScript

This is one of the most important distinctions in TypeScript's type system. The short answer: **`unknown` is the type-safe counterpart of `any`.**

---

### 1. The Conceptual Difference

Both represent "a value whose type I don't know," but they differ in what the *compiler* lets you do afterward:

- **`any`** opts you *out* of the type system entirely. You can do anything with it — the compiler won't complain.
- **`unknown`** opts you *into* safe handling. The compiler forces you to narrow the type before operating on the value.

> `any` says "trust me, I know what this is."
> `unknown` says "I don't know yet — prove it before using it."

---

### 2. How the Type System Treats Each

#### Assignability

```typescript
// any — flows freely in both directions
let a: any = 42;
let num: number = a;   // OK

// unknown — only flows IN freely
let u: unknown = 42;
let num2: number = u;  // ERROR: Type 'unknown' not assignable to 'number'
```

#### Property Access / Method Calls

```typescript
let a: any = { name: "Alice" };
console.log(a.name);        // OK
console.log(a.foo.bar.baz); // OK (runtime may explode)

let u: unknown = { name: "Alice" };
console.log(u.name);        // ERROR: Object is of type 'unknown'
```

#### Type Guards Unlock `unknown`

```typescript
function processValue(val: unknown): string {
  if (typeof val === "string") return val.toUpperCase();   // narrowed to string
  if (typeof val === "number") return val.toFixed(2);     // narrowed to number
  if (val instanceof Date)     return val.toISOString();  // narrowed to Date
  return String(val);
}
```

---

### 3. The Danger of `any` vs. the Safety of `unknown`

```typescript
// any — compiler stays silent while you build a runtime bug
function parseConfig(json: string): any {
  return JSON.parse(json);
}
const config = parseConfig('{"port": "8080"}');
const port: number = config.port;     // No error! But it's actually a string at runtime
const timeout = config.timeout * 1000; // No error! Result: NaN
```

With `unknown`, you're *forced* to validate before use, which surfaces bugs at compile time.

#### Production pattern: use Zod at boundaries

```typescript
import { z } from "zod";

const AppConfigSchema = z.object({ port: z.number(), host: z.string() });
type AppConfig = z.infer<typeof AppConfigSchema>;

function parseConfig(json: string): AppConfig {
  const raw: unknown = JSON.parse(json); // treat JSON.parse result as unknown
  return AppConfigSchema.parse(raw);     // throws ZodError with precise messages if invalid
}
```

---

### 4. When to Use Which

**Prefer `unknown` when:**
- Receiving data from external boundaries: API responses, `JSON.parse`, `localStorage`, `catch` clauses
- Writing generic utility functions that must handle any input
- Handling errors (`catch (err: unknown)` — enforced by `useUnknownInCatchVariables`)
- Building plugin/extension systems with opaque config

```typescript
async function riskyOperation(): Promise<void> {
  try {
    await doSomething();
  } catch (err: unknown) {
    if (err instanceof Error) {
      console.error("Failed:", err.message);
    } else {
      console.error("Unknown failure:", String(err));
    }
  }
}
```

**Use `any` (rarely and explicitly) when:**
- Incrementally migrating a JavaScript codebase
- Fighting broken third-party type definitions (prefer `as unknown as CorrectType`)
- A deliberate, contained escape hatch in low-level utilities with a comment explaining why

---

### 5. Summary Table

| Concern | `any` | `unknown` |
|---|---|---|
| Assignable from anything | Yes | Yes |
| Assignable to anything | Yes | No |
| Property access without guard | Yes | No |
| Arithmetic without guard | Yes | No |
| Requires type narrowing | No | Yes |
| Type-safe | No | Yes |
| Right for trust boundaries | Rarely | Yes |
| Right for migration/escape hatch | Yes | No |

**The guiding principle:** use `unknown` at every trust boundary (external data, dynamic inputs, error handling), and use `any` only as a deliberate, contained escape hatch. When you reach for `any`, ask yourself if `unknown` + a type guard is feasible — it almost always is, and produces safer, more self-documenting code.
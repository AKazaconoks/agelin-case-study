<!-- before / typescript-pro / typescript-pro-4-unknown-vs-any / run 2 -->

**Duration**: 77.8s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 77.76s > 60s

---
Here is the full answer from the `typescript-pro` agent:

---

## `unknown` vs `any` in TypeScript

The one-sentence summary: **`any` opts you out of the type system entirely, while `unknown` keeps you inside it.** Both types can hold a value of any shape, but what you're allowed to *do* with that value differs dramatically.

---

### 1. Conceptual Difference

- **`any`**: "Trust me, I know what this is. Do not check anything I do with it." The compiler fully steps aside.
- **`unknown`**: "I genuinely do not know what this is yet. Force me to prove what it is before I use it." The compiler holds its ground.

`unknown` was introduced precisely because `any` is too powerful — it silently disables type checking not just for the variable itself, but for everything that interacts with it.

---

### 2. How the Type System Treats Each

#### Assignability — what flows IN

Both accept assignment from every type:

```typescript
let a: any;
let u: unknown;

a = 42;       u = 42;
a = "hello";  u = "hello";
a = {};       u = {};
```

#### Assignability — what flows OUT

```typescript
let a: any    = "hello";
let u: unknown = "hello";

let s1: string = a; // OK — compiler trusts you
let s2: string = u; // ERROR: Type 'unknown' is not assignable to type 'string'
```

#### Operations permitted on the value

```typescript
let a: any = getSomeValue();
let u: unknown = getSomeValue();

// Property access
a.foo.bar;  // OK (no error, even if it crashes at runtime)
u.foo;      // ERROR: Object is of type 'unknown'

// Function calls
a();        // OK
u();        // ERROR: Object is of type 'unknown'

// Arithmetic
a + 1;      // OK
u + 1;      // ERROR: Object is of type 'unknown'

// Explicit assertion — you take responsibility
(u as string).toUpperCase(); // OK
```

---

### 3. Practical Examples

#### Narrowing is required with `unknown`

```typescript
function processInput(input: unknown): string {
  if (typeof input === "string") {
    return input.toUpperCase(); // OK — narrowed to string
  }
  if (typeof input === "number") {
    return input.toFixed(2);    // OK — narrowed to number
  }
  return String(input);
}
```

#### Error handling (the most common real-world use case)

```typescript
// BAD — any silently allows unsafe access
try { ... } catch (e: any) {
  console.error(e.message); // compiles, but crashes if e isn't an Error
}

// GOOD — unknown forces you to check
try { ... } catch (e: unknown) {
  if (e instanceof Error) {
    console.error(`Failed: ${e.message}`); // safe
  }
}
```

#### Deserializing external data (APIs, `JSON.parse`)

```typescript
function isUser(value: unknown): value is User {
  return (
    typeof value === "object" && value !== null &&
    "id" in value && "name" in value && "email" in value
  );
}

async function fetchUser(id: number): Promise<User> {
  const data: unknown = await response.json();
  if (!isUser(data)) throw new Error("Invalid payload");
  return data; // TypeScript now knows this is User
}
```

This pairs perfectly with schema validators like `zod`:

```typescript
const UserSchema = z.object({ id: z.number(), name: z.string() });
const data: unknown = await response.json();
return UserSchema.parse(data); // throws with full details if invalid
```

---

### 4. When to Prefer `unknown` over `any`

| Situation | Prefer |
|---|---|
| `catch` clause variables | `unknown` (enforced in `strict` mode) |
| Deserializing API / JSON responses | `unknown` |
| Function parameters accepting arbitrary input | `unknown` |
| Migrating a large JS codebase incrementally | `any` temporarily |
| Truly untyped third-party libraries | `any` (or write ambient declarations) |

---

### Summary Table

| | `any` | `unknown` |
|---|---|---|
| Accepts assignment from all types | Yes | Yes |
| Assignable to other types without narrowing | **Yes** | **No** |
| Property access without narrowing | Allowed | Compile error |
| Function call without narrowing | Allowed | Compile error |
| Propagates unsafety to consumers | **Yes** | **No** |
| Recommended for external data boundaries | No | **Yes** |

**The bottom line:** reach for `unknown` at every boundary where data enters your system from the outside world (APIs, `JSON.parse`, `catch` blocks, user input). Reserve `any` for rare cases where you're deliberately escaping the type system and fully understand the consequences. If you find yourself writing `as any` repeatedly to silence errors, that's a signal your types are wrong upstream — not that `any` is the right tool.
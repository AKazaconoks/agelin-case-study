<!-- after / typescript-pro / typescript-pro-1-interfaces-vs-types / run 2 -->

**Duration**: 64.6s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 64.58s > 60s

---
Here is the full answer from the `typescript-pro` agent:

---

## `interface` vs `type` in TypeScript

For object shapes, they are **nearly interchangeable**, but each has distinct capabilities.

---

### 1. Declaration Merging

`interface` supports it; `type` does not.

```ts
interface Window { myCustomProp: string }
interface Window { anotherProp: number }
// Merged — Window now has both. This is how lib.dom.d.ts works.

type Foo = { a: number };
type Foo = { b: string }; // Error: Duplicate identifier 'Foo'.
```

---

### 2. Extending / Composing

**`interface extends`** catches member conflicts at definition time:

```ts
interface A { x: number }
interface B { x: string }
interface C extends A, B {} // Error: Types of property 'x' are incompatible.
```

**`type &` intersection** silently turns conflicts into `never`:

```ts
type A = { x: number };
type B = { x: string };
type C = A & B; // No error here — x becomes `never` at usage. Harder to debug.
```

---

### 3. Things Only `type` Can Do

```ts
type StringOrNumber = string | number;           // unions
type Point2D = [x: number, y: number];           // tuples
type HttpMethod = "GET" | "POST" | "PUT";        // literal unions
type Nullable<T> = { [K in keyof T]: T[K] | null }; // mapped types
type Unwrap<T> = T extends Promise<infer U> ? U : T; // conditional types
type UserId = string;                            // primitive aliases
type EventName = `on${Capitalize<string>}`;      // template literal types
```

None of these are possible with `interface`.

---

### 4. Error Message Readability

`interface` names are preserved; `type` aliases are inlined — which can produce enormous error messages for complex types.

```ts
type PersonType = { name: string; age: number };
interface PersonInterface { name: string; age: number }

greetType(42);
// Error: ... not assignable to '{ name: string; age: number }'. ← expanded

greetInterface(42);
// Error: ... not assignable to 'PersonInterface'. ← compact
```

---

### 5. Performance

The TypeScript team recommends `interface` for object shapes. Interfaces are cached by name; intersections are re-evaluated structurally every time. Matters at scale.

---

### 6. Summary Table

| Feature | `interface` | `type` |
|---|---|---|
| Object shape | Yes | Yes |
| Declaration merging | **Yes** | No |
| `extends` (conflict detection) | **Yes** | No (use `&`) |
| Unions / Tuples | No | **Yes** |
| Conditional / Mapped types | No | **Yes** |
| Template literal types | No | **Yes** |
| Primitive aliases | No | **Yes** |
| Class `implements` | Yes | Yes (object shapes only) |
| Compact error messages | **Yes** | No (inlined) |
| Type-check performance | **Better** | Slightly slower |

---

### Recommendation

- Need a **union, tuple, conditional, mapped, or template literal type** → use `type`
- Defining a **class contract or library public API** (that consumers may augment) → use `interface`
- Pure **internal object shape** → either works; pick one and be consistent
- Writing `.d.ts` files → prefer `interface` so downstream consumers can merge into it

Enforce consistency with the `@typescript-eslint/consistent-type-definitions` rule.
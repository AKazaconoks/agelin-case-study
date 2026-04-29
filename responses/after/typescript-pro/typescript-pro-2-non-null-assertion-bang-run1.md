<!-- after / typescript-pro / typescript-pro-2-non-null-assertion-bang / run 1 -->

**Duration**: 38.2s
**Strict pass**: false
**Timed out**: false
**Failure reason**: assertion failed

---
## The Non-Null Assertion Operator (`!`)

### What it is

The `!` placed after an expression is called the **non-null assertion operator**. It was introduced in **TypeScript 2.0**.

It tells the TypeScript compiler: "I know this value is neither `null` nor `undefined` at this point — trust me, don't widen the type to include those."

---

### How it works in the type system

TypeScript's `--strictNullChecks` mode tracks `null` and `undefined` as distinct types. When a value has type `T | null | undefined`, you normally cannot access members on it without a guard:

```typescript
function process(value: string | null) {
  // Error: Object is possibly 'null'
  console.log(value.toUpperCase());

  // OK — the ! strips null/undefined from the type
  console.log(value!.toUpperCase());
}
```

For any expression `e` of type `T | null | undefined`, writing `e!` produces a value typed as `NonNullable<T>` — `null` and `undefined` are removed from the union. The operator is **purely a compile-time instruction**; it emits no runtime code whatsoever, which is exactly why the compiled JS you saw was identical minus the `!`.

---

### When and why you would use it

Use it when you have **out-of-band knowledge** the compiler cannot verify:

- Interop with untyped or loosely-typed APIs (AST walkers, DOM, third-party libs) where a property is typed as optional but you know it's always present in context.
- Post-validation code paths where you checked a value earlier but the check isn't visible to control-flow analysis.
- Initialization patterns the compiler can't follow (DI frameworks, test `beforeEach` hooks).

In the TSLint example, the author knows `node.parent` is guaranteed to be set by the time this code runs, but the type definition declares it as `Node | undefined`. The `!` sidesteps the spurious error without an unnecessary `if (node.parent)` guard.

---

### Caveats and risks

| Risk | Detail |
|---|---|
| **Runtime crash** | The compiler takes you at your word. If the value is actually `null`/`undefined` at runtime, you get a `TypeError`. |
| **Silences useful errors** | Overusing `!` defeats the purpose of `--strictNullChecks`. |
| **Maintenance trap** | If the type later changes to genuinely allow `null`, the `!` will suppress the warning you actually need. |
| **Not a type guard** | `x!` doesn't affect the type of `x` on subsequent lines — only the type of the `x!` expression itself. |

A safer alternative where performance allows:

```typescript
function assertDefined<T>(val: T | null | undefined, msg: string): T {
  if (val == null) throw new Error(msg);
  return val;
}

assertDefined(node.parent, "node.parent must exist").kind
```

---

### Illustrative example

```typescript
let config: Config | undefined;

function getApiUrl(): string {
  // We know config has been initialized, but the compiler can't prove it
  return config!.apiUrl;
}
```

Output JS:
```javascript
function getApiUrl() {
  return config.apiUrl;  // the ! is completely erased
}
```

**Bottom line:** `!` is an escape hatch, not a routine tool. Reach for it when you genuinely know more than the compiler can infer, document *why* you know, and prefer a real runtime guard in any code path where the assumption could be violated.
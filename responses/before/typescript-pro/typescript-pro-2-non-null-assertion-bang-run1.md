<!-- before / typescript-pro / typescript-pro-2-non-null-assertion-bang / run 1 -->

**Duration**: 55.4s
**Strict pass**: false
**Timed out**: false
**Failure reason**: assertion failed

---
## TypeScript's Non-Null Assertion Operator (`!`)

The `!` you're seeing is TypeScript's **non-null assertion operator**, introduced in TypeScript 2.0.

---

### What it is and what it does

It's a **compile-time type assertion** that tells the compiler: *"I guarantee this expression is neither `null` nor `undefined` — trust me."*

When `--strictNullChecks` is enabled, TypeScript tracks nullability. A value typed as `Node | undefined` can't be used where a plain `Node` is expected without first proving it's non-null. The `!` operator is that proof — by assertion rather than narrowing:

```ts
// Without !: type error under strictNullChecks
const kind = node.parent.kind; // Error: Object is possibly 'undefined'

// With !: you assert parent is non-null
const kind = node.parent!.kind; // OK
```

It narrows the type from `T | null | undefined` to just `T`.

---

### Why it compiles away to nothing

The `!` is **purely a type-level construct** — it carries zero runtime semantics. TypeScript erases all type-level syntax to produce valid JavaScript, and since JavaScript has no type system, there's nothing to emit:

```ts
// TypeScript input
node.parent!.kind

// JavaScript output — the ! simply disappears
node.parent.kind
```

No runtime null check is inserted. The behavior is identical to writing `node.parent.kind` directly.

---

### When to use it

**DOM APIs:** `document.getElementById` returns `HTMLElement | null`, but you know the element exists in your HTML.

**Class fields initialized outside the constructor** (with `strictPropertyInitialization`):
```ts
class Service {
    private db!: DatabaseConnection; // initialized by DI, not the constructor
}
```

**After a guard the compiler can't follow across function boundaries** — though a type predicate (`x is T`) is the cleaner fix.

---

### The danger

The `!` is a **promise you make with no enforcement**. If you're wrong, you get `TypeError: Cannot read properties of null` at runtime — TypeScript won't warn you. Treat it like a `as` cast: a smell that warrants a comment.

When the null case is a legitimate program state rather than an invariant violation, prefer the safer alternatives:

```ts
node.parent?.kind        // optional chaining — returns undefined instead of throwing
node.parent ?? fallback  // nullish coalescing — provide a default
```

---

### Its relationship to `--strictNullChecks`

Without `--strictNullChecks`, `null` and `undefined` are assignable to every type, so nullability isn't tracked — and `!` is **syntactically valid but meaningless**. It only becomes useful when strict null checks are on, which is what makes `string` and `string | null` distinct types.

```jsonc
{
  "compilerOptions": {
    "strict": true          // enables strictNullChecks (among others)
  }
}
```

---

### Quick reference

| Syntax | Runtime effect | Purpose |
|---|---|---|
| `foo!` | None (erased) | Assert non-null to the type checker |
| `foo?.bar` | Short-circuits to `undefined` | Safe access when null is valid |
| `foo ?? bar` | Returns `bar` if `foo` is null/undefined | Provide a default |
| `foo as T` | None (erased) | Assert type to the type checker |
<!-- after / typescript-pro / typescript-pro-2-non-null-assertion-bang / run 3 -->

**Duration**: 48.7s
**Strict pass**: false
**Timed out**: false
**Failure reason**: assertion failed

---
## TypeScript Non-Null Assertion Operator (`!`)

### 1. What it is and what it does

The `!` suffix is called the **non-null assertion operator**. It is a purely compile-time instruction that tells the TypeScript type checker: "trust me — this expression is neither `null` nor `undefined` at this point in the code."

TypeScript's strict null checks (`strictNullChecks: true`) track `null` and `undefined` as distinct types. When you have a value typed as `T | null | undefined`, the compiler refuses to let you access `.property` on it without first narrowing the type. The `!` operator performs that narrowing without any runtime guard:

```ts
function getLength(s: string | null): number {
  // Without !: error TS2531: Object is possibly 'null'.
  // return s.length;

  // With !: tells the compiler s is definitely string here.
  return s!.length;
}
```

The operator was introduced in **TypeScript 2.0** alongside `strictNullChecks`, which is why TS 1.5 rejected it with a parse error.

In the tslint example you found:

```ts
if (node.parent!.kind === ts.SyntaxKind.ObjectLiteralExpression) {
```

`node.parent` is typed as `Node | undefined`. The author knows that by the time this code runs `parent` is guaranteed to be set, so they assert that rather than writing a runtime guard.

---

### 2. Why it disappears from the JS output

The `!` carries **no runtime semantics whatsoever**. It is erased during emit, exactly like type annotations, `interface` declarations, or `as` casts. The compiler only uses it to satisfy the type checker; it emits nothing to JavaScript for it.

```ts
// TypeScript source
const value = maybeNull!.toString();

// Emitted JavaScript — the ! is simply gone
const value = maybeNull.toString();
```

If your assertion is wrong and the value actually is `null` at runtime, JavaScript throws `TypeError: Cannot read properties of null`. There is no safety net — the operator is a promise you make to the compiler, not a check it performs for you.

---

### 3. When to use it (and when not to)

**Appropriate uses:**

- **Framework-initialised fields** that are set before any method accesses them, but TypeScript cannot verify:
  ```ts
  class MyComponent {
    @Input() title!: string; // "definite assignment assertion" variant
  }
  ```
- **After an invariant the compiler cannot see**, when you have already checked a condition but type narrowing doesn't carry across a boundary:
  ```ts
  if (!user) throw new Error('user must exist');
  doSomethingWith(user!);
  ```
- **AST/parser code** (exactly like the tslint case), where structural invariants are well-understood but not expressible in the type system.

**When to prefer alternatives instead:**

| Situation | Better approach |
|---|---|
| Value might legitimately be absent | Optional chaining: `node.parent?.kind` |
| You want a fallback value | Nullish coalescing: `node.parent ?? defaultNode` |
| You need to narrow and do real work | Runtime `if` guard or type predicate |
| You just want to silence the compiler | Fix the type — the error is probably real |

---

### 4. Illustrative example

```ts
// document.getElementById is typed as returning HTMLElement | null

// Option A: runtime guard (compiler narrows automatically — preferred)
const el = document.getElementById('my-canvas');
if (!(el instanceof HTMLCanvasElement)) {
  throw new Error('Canvas element not found');
}
const ctx = el.getContext('2d'); // OK

// Option B: non-null assertion (you take full responsibility)
const ctx2 = document.getElementById('my-canvas')!.getContext('2d');
// Compiles cleanly; runtime crash if the element is absent.
```

---

**Bottom line:** `!` is an escape hatch from `strictNullChecks`, not a runtime guard. It is justified when you have out-of-band knowledge the compiler lacks, but treat it as a code smell when used just to avoid thinking about nullability. Prefer `?.`, `??`, or explicit narrowing guards wherever the null case is a real possibility.
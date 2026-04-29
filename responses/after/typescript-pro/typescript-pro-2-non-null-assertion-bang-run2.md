<!-- after / typescript-pro / typescript-pro-2-non-null-assertion-bang / run 2 -->

**Duration**: 46.7s
**Strict pass**: false
**Timed out**: false
**Failure reason**: assertion failed

---
## The Non-Null Assertion Operator in TypeScript

### What it is

The `!` postfix is called the **non-null assertion operator**. It tells the TypeScript type checker: "I assert this value is neither `null` nor `undefined` — trust me." It strips `null | undefined` from the type, allowing the expression to pass `strictNullChecks` without an explicit guard.

```ts
function greet(name: string | null): string {
  return name!.toUpperCase(); // 'name!' has type 'string', not 'string | null'
}
```

### Why it disappears in emitted JavaScript

The operator is **purely a compile-time annotation**. TypeScript's emit step erases all type-level constructs, and `!` produces zero runtime behavior — no guard, no check, no wrapper. The JS output is identical to source without it.

This is by design: TypeScript's contract is that emitted JS is the original program with types erased, not a transformed one.

### When to use it

Use it when you have an invariant the compiler can't see:

```ts
// DOM query whose existence is guaranteed by your HTML
const canvas = document.querySelector<HTMLCanvasElement>('#game')!;

// TSLint/compiler AST code where parent is guaranteed non-null by context
if (node.parent!.kind === ts.SyntaxKind.ObjectLiteralExpression) { ... }
```

### Caveats

| Risk | Detail |
|---|---|
| No runtime protection | If the value is actually `null`, you still get a `TypeError` |
| Lies to the compiler | A wrong assertion silences errors that would otherwise catch bugs |
| Suppresses useful checks | Overuse defeats the purpose of `strictNullChecks` |

### Safer alternatives

```ts
// 1. Optional chaining — safe at both type and runtime levels
if (node.parent?.kind === ts.SyntaxKind.ObjectLiteralExpression) { ... }

// 2. Explicit null guard — narrows the type for the whole block
if (node.parent == null) throw new Error('node.parent must exist');
node.parent.kind; // compiler knows non-null here

// 3. Typed helper that throws with a descriptive message
function assertDefined<T>(val: T | null | undefined, msg: string): T {
  if (val == null) throw new Error(msg);
  return val;
}
const parent = assertDefined(node.parent, 'node.parent must be set');
// compile-safe AND runtime-safe
```

**Summary:** `!` is a type-level cast that vanishes in JS. Use it sparingly when you have a genuine invariant the compiler can't infer, and prefer `?.`, explicit guards, or a throwing `assertDefined` helper whenever practical.
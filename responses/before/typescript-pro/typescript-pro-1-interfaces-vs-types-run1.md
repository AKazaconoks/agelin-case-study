<!-- before / typescript-pro / typescript-pro-1-interfaces-vs-types / run 1 -->

**Duration**: 57.3s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the typescript-pro agent's answer:

---

## `interface` vs `type` in TypeScript

At the surface level, your two examples produce **structurally identical types** — they are fully interchangeable for assignment. The real differences lie in capabilities and behavior.

---

### 1. Declaration Merging

This is the **most important behavioral difference**.

`interface` supports declaration merging — declaring the same name twice silently combines them:

```ts
interface Window { myProp: string }
interface Window { otherProp: number }
// Window now has both properties
```

`type` aliases do **not** merge — redeclaring the same name is a compile error:

```ts
type Foo = { a: number };
type Foo = { b: string }; // Error: Duplicate identifier 'Foo'
```

---

### 2. `extends` vs `&` — Conflict Behavior

`interface extends` is **eager**: conflicting property types produce an error at the definition site.

```ts
interface A { x: number }
interface B extends A { x: string } // Error immediately
```

Type intersection `&` is **lazy**: conflicts silently produce `never` rather than erroring:

```ts
type A = { x: number };
type B = A & { x: string }; // No error
type C = B["x"]; // Resolves to `never`
```

`extends` gives you earlier, clearer feedback on type conflicts.

---

### 3. What `type` Can Do That `interface` Cannot

`type` is strictly more expressive — it can alias *any* type expression:

```ts
type ID = string;                                  // primitive alias
type Result = "success" | "failure";               // union
type Pair = [string, number];                      // tuple
type IsString<T> = T extends string ? true : false; // conditional type
type EventName = `on${string}`;                    // template literal
```

`interface` is restricted to object shapes.

---

### 4. Performance

The TypeScript compiler can cache and compare named interfaces by identity, while complex `type` aliases (especially intersections) must be structurally expanded on each use. For most codebases this is negligible, but at scale (large monorepos, deeply complex generics), `interface` wins. The [TypeScript performance wiki](https://github.com/microsoft/TypeScript/wiki/Performance) recommends `interface` over type intersections for object shapes.

---

### 5. The Rule of Thumb

| Feature | `interface` | `type` |
|---|---|---|
| Object shapes | Yes | Yes |
| Unions / tuples / primitives | No | **Yes** |
| Conditional / mapped types | No | **Yes** |
| Declaration merging | **Yes** | No |
| Conflict detection on extension | **Yes** (error) | No (silent `never`) |
| Module augmentation | **Yes** | No |
| Compiler performance (objects) | **Slightly better** | Fine for most |

**Recommendation:** Default to `interface` for object shapes and class contracts. Reach for `type` only when you need something `interface` cannot express — unions, tuples, conditional types, mapped types, or primitive aliases. This keeps declaration merging available as a free capability and signals clear intent to readers.
<!-- after / react-pro / react-pro-3-useeffect-infinite-loop-object / run 3 -->

**Duration**: 50.5s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
## Why `useEffect` Loops on Objects and Arrays

**Root cause: reference equality**

React's dependency comparison uses `Object.is`, which is strict reference equality. Every render, `{}` and `[]` literals create brand-new heap objects. So even though `{ a: 1 }` and `{ a: 1 }` are semantically equal, `Object.is({}, {})` is `false`. The cycle looks like this:

1. Render — `obj` is a new `{}` reference.
2. Effect runs — `setObj({})` creates another new `{}` reference.
3. State changed (by reference) — React schedules a re-render.
4. Go to 1.

Primitives (`string`, `number`, `boolean`) do not have this problem because `Object.is(1, 1)` is `true`.

---

## Solutions

### 1. Empty dependency array — run the effect once

Use this when the effect genuinely only needs to run on mount.

```js
useEffect(() => {
  setIngredients({});
}, []); // no dependencies — runs once after the first render
```

**Caveat:** ESLint's `exhaustive-deps` rule will warn if you reference props or state inside the effect but omit them here. That warning is usually correct — don't silence it unless you are certain you want mount-only semantics.

---

### 2. Restructure state to use primitives

Objects are often proxies for a small set of primitive flags. Flatten them and the problem disappears naturally.

```js
// Before — causes the loop
const [filter, setFilter] = useState({ active: true, page: 1 });

// After — primitives compare by value
const [active, setActive] = useState(true);
const [page, setPage] = useState(1);
```

This is the cleanest long-term solution because it also makes your state shape explicit and easier to test.

---

### 3. Memoize the object with `useMemo` or `useCallback`

When an object is derived from other values, memoize it so the reference is stable across renders.

```js
const filter = useMemo(
  () => ({ active, page }),
  [active, page] // recreated only when a primitive changes
);

useEffect(() => {
  fetchData(filter);
}, [filter]); // stable reference — no loop
```

For functions passed as dependencies, use `useCallback` in the same way.

---

### 4. `useRef` to store and compare the previous value manually

When you need full control over the comparison logic without adding a library.

```js
import { useEffect, useRef } from 'react';

function useDeepEffect(callback, deps) {
  const previousDeps = useRef(undefined);

  const hasChanged =
    previousDeps.current === undefined ||
    deps.some(
      (dep, i) => JSON.stringify(dep) !== JSON.stringify(previousDeps.current[i])
    );

  if (hasChanged) {
    previousDeps.current = deps;
  }

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(callback, hasChanged ? deps : previousDeps.current);
}
```

Usage:

```js
useDeepEffect(() => {
  processIngredients(ingredients);
}, [ingredients]);
```

---

### 5. `use-deep-compare-effect` library

If you reach for deep comparison frequently, this well-maintained package wraps the pattern above cleanly.

```bash
npm install use-deep-compare-effect   # ~1 kB minzipped
```

```js
import useDeepCompareEffect from 'use-deep-compare-effect';

useDeepCompareEffect(() => {
  processIngredients(ingredients);
}, [ingredients]); // deep equality check — no loop on equal content
```

Drop-in replacement for `useEffect`. Reach for this only when the object comes from outside your component and you can't memoize or restructure it.

---

### 6. `JSON.stringify` as a dependency (quick, with caveats)

```js
useEffect(() => {
  processIngredients(ingredients);
  // eslint-disable-next-line react-hooks/exhaustive-deps
}, [JSON.stringify(ingredients)]);
```

Works because the serialized string is a primitive. **Caveats:**

| Issue | Detail |
|---|---|
| Key ordering | `{a:1,b:2}` and `{b:2,a:1}` stringify differently despite being equal |
| Non-serializable values | `undefined`, `Function`, `Symbol`, `Date`, `Map`, `Set`, circular refs are dropped or throw |
| Performance | Serializing large objects on every render is expensive |

Use only for small, flat, JSON-safe objects as a quick fix.

---

## Decision guide

```
Is the effect mount-only (no reactive deps)?
  └─ Yes → empty deps array []

Does the object come from your own state/derived computation?
  └─ Yes → useMemo / useCallback to stabilize the reference

Can you flatten the object into primitives?
  └─ Yes → restructure state (cleanest solution)

Object comes from a prop or external source you can't control?
  └─ reach for useDeepCompareEffect or a useRef manual comparison
  └─ JSON.stringify only for small, flat, serializable shapes
```

---

**Key takeaway:** The pattern `useEffect(() => { setState({}) }, [state])` is almost always a design error — you're unconditionally overwriting state on every change to that same state. Before reaching for deep comparison, question whether the dependency belongs in the array at all, or whether the state shape itself needs refactoring.
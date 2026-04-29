<!-- before / react-pro / react-pro-3-useeffect-infinite-loop-object / run 3 -->

**Duration**: 76.2s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 76.25s > 60s

---
Here is the expert answer from the react-pro agent:

---

## Why This Happens: Reference Equality vs. Value Equality

JavaScript uses **reference equality** when comparing objects and arrays. Every time your component renders, `{}` and `[]` literals create brand-new objects in memory, even if their contents are identical.

```js
{} === {}              // false
[] === []              // false
{ a: 1 } === { a: 1 } // false

// Primitives compare by value:
1 === 1           // true
"hello" === "hello" // true
```

React's `useEffect` dependency array uses `Object.is` (essentially `===`) to compare each dependency between renders. So when you write:

```js
useEffect(() => {
  setIngredients({});
}, [ingredients]);
```

The loop unfolds like this:

1. Component renders, `ingredients` is `{}` (reference A)
2. Effect runs, calls `setIngredients({})` — a new `{}` (reference B)
3. State update triggers a re-render, `ingredients` is now reference B
4. React compares B vs A — they are not equal
5. Effect runs again... forever

---

## Solutions

### 1. Use a Primitive Dependency

The simplest fix: depend on a specific scalar value extracted from the object, not the object itself.

```js
// Bad: depends on the whole object reference
useEffect(() => {
  fetchUserData(user.id);
}, [user]);

// Good: depend only on the primitive you actually care about
useEffect(() => {
  if (user.id) fetchUserData(user.id);
}, [user.id]); // stable — only re-runs when the id changes
```

### 2. Restructure State into Primitives

Split one large object into individual `useState` calls — eliminates the reference-equality problem entirely.

```js
// Before
const [filters, setFilters] = useState({ category: "all", minPrice: 0 });
useEffect(() => { fetchProducts(filters); }, [filters]); // unstable

// After
const [category, setCategory] = useState("all");
const [minPrice, setMinPrice]  = useState(0);
useEffect(() => { fetchProducts({ category, minPrice }); }, [category, minPrice]);
```

### 3. `useMemo` to Stabilize the Reference

When the object is derived from other state/props, memoize its construction so the reference only changes when the underlying primitives change.

```js
const filters = useMemo(
  () => ({ categoryId, minPrice }),
  [categoryId, minPrice]   // primitives — stable comparison
);

useEffect(() => {
  fetchProducts(filters);
}, [filters]); // now stable; won't loop
```

### 4. `useRef` + Deep Comparison (Last Resort)

Build a drop-in replacement for `useEffect` that uses `lodash.isEqual` instead of `===`:

```js
import { useEffect, useRef } from "react";
import isEqual from "lodash.isequal";

function useDeepCompareEffect(callback, dependencies) {
  const signalRef = useRef(0);
  const previousDepsRef = useRef(undefined);

  if (!isEqual(previousDepsRef.current, dependencies)) {
    previousDepsRef.current = dependencies;
    signalRef.current += 1;
  }

  // useEffect only sees a stable numeric counter
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(callback, [signalRef.current]);
}
```

Usage is a drop-in swap:
```js
useDeepCompareEffect(() => {
  fetchProducts(filters);
}, [filters]); // now compares by value, not reference
```

### 5. `JSON.stringify` (Quick but Flawed)

```js
useEffect(() => {
  fetchProducts(filters);
  // eslint-disable-next-line react-hooks/exhaustive-deps
}, [JSON.stringify(filters)]);
```

**Caveats:** key ordering matters (`{a,b}` ≠ `{b,a}`), non-serializable values (`undefined`, functions, `Date`) are silently mangled, and it's expensive for large objects. Avoid in production.

---

## Which Approach to Use When

| Situation | Recommended Approach |
|---|---|
| You only care about one or two fields | Extract primitive deps (`user.id`, `user.role`) |
| State is a loose grouping of primitives | Split into separate `useState` calls |
| Object is derived from primitive props/state | `useMemo` to stabilize the reference |
| Deep nested structure you can't flatten | `useDeepCompareEffect` with `lodash.isEqual` |
| Quick debugging/throwaway | `JSON.stringify` (acknowledge trade-offs) |

**Key rule of thumb:** if you find yourself putting an object in a `useEffect` dependency array, treat it as a signal to reconsider your state shape first. The `react-hooks/exhaustive-deps` ESLint rule is your friend — repeatedly suppressing it means your state structure needs rethinking, not that the rule is wrong.
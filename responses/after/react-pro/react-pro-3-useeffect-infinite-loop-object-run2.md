<!-- after / react-pro / react-pro-3-useeffect-infinite-loop-object / run 2 -->

**Duration**: 65.2s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 65.19s > 60s

---
Here's the full answer from the `react-pro` agent:

---

## Why This Happens: Referential Equality

React's `useEffect` dependency comparison uses `Object.is` (essentially `===`) to check whether a dependency changed between renders. For primitive values (`string`, `number`, `boolean`), this works as expected: `5 === 5` is `true`. For objects and arrays, `===` compares *references*, not contents.

Every render, `{}` and `[]` literals produce a **new object in memory**, so `Object.is({}, {})` is always `false` — even if both objects are structurally identical. This means:

1. `useEffect` runs because it sees a "changed" dependency.
2. Inside the effect, `setObj({})` triggers a re-render.
3. The re-render produces a new `{}` reference.
4. `useEffect` sees the reference changed again.
5. Infinite loop.

---

## Solutions

### 1. Depend on Primitive Values (Best default approach)

If only specific fields drive the effect's logic, depend on those fields directly instead of the whole object.

```js
// Bad: re-runs whenever the `user` reference changes
useEffect(() => {
  fetchPermissions(user.id);
}, [user]);

// Good: re-runs only when user.id actually changes (a primitive comparison)
useEffect(() => {
  fetchPermissions(user.id);
}, [user.id]);
```

**When to use:** You know which specific fields are relevant. This is the most performant and readable option — reach for this first.

---

### 2. Store Primitives in State Separately

Rethink your state shape so the dependency is a primitive to begin with.

```js
// Instead of grouping into an object:
const [filter, setFilter] = useState({ query: '', page: 1 });

// Split into primitives:
const [query, setQuery] = useState('');
const [page, setPage] = useState(1);

useEffect(() => {
  fetchResults(query, page);
}, [query, page]); // Both are primitives — safe
```

---

### 3. `JSON.stringify` in the Dependency Array

Serialize the object to a string for comparison.

```js
useEffect(() => {
  fetchProducts(filters);
  // eslint-disable-next-line react-hooks/exhaustive-deps
}, [JSON.stringify(filters)]);
```

**Caveats:** Key order inconsistency can cause false positives (`{ a:1, b:2 }` vs `{ b:2, a:1 }` stringify differently). Only use for small, stable-shaped, serializable objects.

---

### 4. `useRef` for Deep Comparison (Custom hook)

```js
import isEqual from 'lodash/isEqual';

function useDeepCompareMemoize(value) {
  const ref = useRef();
  if (!isEqual(value, ref.current)) {
    ref.current = value;
  }
  return ref.current;
}

function useDeepCompareEffect(callback, dependencies) {
  useEffect(callback, dependencies.map(useDeepCompareMemoize));
}

// Usage:
useDeepCompareEffect(() => {
  initializeService(config);
}, [config]); // runs only when config content actually differs
```

**When to use:** Dependencies are deeply nested and you can't decompose them into primitives. The `use-deep-compare-effect` package (~1 kB) wraps this same pattern.

---

### 5. `useMemo` to Stabilize the Reference

If the object is *derived* from other state or props, memoize it.

```js
const filteredItems = useMemo(
  () => items.filter(item => item.status === filter),
  [items, filter]
);

useEffect(() => {
  logAnalytics(filteredItems);
}, [filteredItems]); // reference is stable when inputs haven't changed
```

---

### 6. Restructure the Effect (Avoid the Pattern Entirely)

Setting state *inside* an effect that depends on that same state is almost always a design error. Use an event handler instead:

```js
// Bad: guaranteed loop
useEffect(() => {
  setIngredients({});
}, [ingredients]);

// Good: call directly from an event handler
function handleReset() {
  setIngredients({});
}
```

---

## Decision Tree

| Situation | Recommended approach |
|---|---|
| Effect uses 1–3 fields from an object | Depend on specific primitive fields |
| Object is a few serializable primitives | `JSON.stringify` (small objects only) |
| Object is derived from other state/props | `useMemo` to stabilize the reference |
| Object comes from outside with unstable refs | `useDeepCompareEffect` with `lodash/isEqual` |
| Effect only sets state based on other state | Move logic to an event handler; no effect needed |

---

## The Root Principle

> **If a value is used to decide whether to run an effect, that value must be referentially stable or a primitive.**

Objects and arrays are never referentially stable unless you explicitly memoize them or store a stable reference in a `ref`. Design your dependency arrays around this constraint.
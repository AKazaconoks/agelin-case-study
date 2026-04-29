<!-- before / react-pro / react-pro-3-useeffect-infinite-loop-object / run 2 -->

**Duration**: 46.3s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
## Why This Causes an Infinite Loop

The root cause is **referential equality**. React's `useEffect` compares dependency array values using `Object.is()` (essentially `===`). For primitive values like numbers and strings, this compares by value. For objects and arrays, this compares by **reference** — meaning two objects with identical contents are still considered different if they are not the same object in memory.

Your loop runs like this:

1. Component renders, `ingredients` is `{}` (reference A)
2. `useEffect` runs because `ingredients` changed
3. `setIngredients({})` creates a brand-new `{}` (reference B) and sets it as state
4. React sees that `ingredients` changed (A !== B), triggers a re-render
5. `useEffect` runs again... and so on forever

## The Fixes

### 1. Remove the dependency entirely (if the effect doesn't need to react to `ingredients`)

If you only need the effect to run once on mount, pass an empty array:

```js
useEffect(() => {
  setIngredients({});
}, []); // runs once after initial render
```

---

### 2. Use `JSON.stringify` for a quick deep-compare (simple cases)

```js
useEffect(() => {
  // do something with ingredients
}, [JSON.stringify(ingredients)]);
```

> **Warning:** `JSON.stringify` has edge cases (ignores `undefined`, doesn't handle circular refs, key order can vary). For production use, prefer a proper deep-equal library like `fast-deep-equal` or the `use-deep-compare-effect` package.

---

### 3. Depend on specific primitive values (best long-term practice)

The cleanest solution is to depend on specific primitive fields extracted from the object rather than the object itself:

```js
const [ingredients, setIngredients] = useState({ name: '', quantity: 0 });

useEffect(() => {
  // effect logic that responds to name or quantity changing
}, [ingredients.name, ingredients.quantity]);
```

React compares these by value, so the loop is broken and you get precise control over when the effect re-runs.

---

### 4. Use `useMemo` to stabilize a reference

If you need a derived object as a dependency, memoize it so its reference only changes when its inputs change:

```js
const stableIngredients = useMemo(
  () => ({ name, quantity }),
  [name, quantity] // primitives — safe to compare
);

useEffect(() => {
  // stableIngredients reference only changes when name or quantity changes
}, [stableIngredients]);
```

---

### 5. Use `useReducer` for complex state

```js
function reducer(state, action) {
  switch (action.type) {
    case 'UPDATE_NAME':
      return { ...state, name: action.payload };
    default:
      return state;
  }
}

function MyComponent() {
  const [state, dispatch] = useReducer(reducer, { name: '', quantity: 0 });

  useEffect(() => {
    // depends on a primitive — safe
  }, [state.name]);
}
```

---

## Summary

| Approach | When to use |
|---|---|
| Empty deps `[]` | Effect only needs to run once on mount |
| Primitive deps `[obj.prop]` | You know exactly which fields matter |
| `useMemo` to stabilize | You need a derived object as a dep |
| `JSON.stringify(obj)` | Quick fix for simple serializable objects |
| `useDeepCompareEffect` | Complex nested objects, infrequent changes |
| `useReducer` | Complex state with multiple transitions |

**Key rule:** Never put a non-memoized object or array literal directly into a `useEffect` dependency array. Either depend on the primitive values inside the object, or stabilize the reference with `useMemo`/`useCallback` first. This eliminates the vast majority of infinite loop bugs in `useEffect`.
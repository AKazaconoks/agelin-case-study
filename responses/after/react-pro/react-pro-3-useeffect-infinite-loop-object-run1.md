<!-- after / react-pro / react-pro-3-useeffect-infinite-loop-object / run 1 -->

**Duration**: 46.3s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
## Why this happens: referential equality

React compares dependency array values with `Object.is`, which is strict reference equality. Every render, `{}` is a brand-new object at a different memory address, so `Object.is(prevIngredients, nextIngredients)` is always `false` — even if both objects have identical contents. The cycle looks like:

1. Component renders, `ingredients` is a new `{}` reference.
2. `useEffect` runs because the reference changed.
3. `setIngredients({})` creates another new `{}` and schedules a re-render.
4. Go to step 1.

Primitive values (`string`, `number`, `boolean`) don't have this problem because `Object.is(1, 1) === true`.

---

## The correct patterns

### Pattern 1: Empty dependency array (most common fix)

If the effect is meant to run once on mount, don't include the object in deps at all.

```js
useEffect(() => {
  setIngredients({});
}, []); // runs once on mount, no loop
```

### Pattern 2: Depend on a derived primitive

Derive a stable primitive from the object and depend on that instead.

```js
const ingredientCount = Object.keys(ingredients).length;

useEffect(() => {
  console.log('ingredient count changed');
}, [ingredientCount]);
```

For arrays, `items.length` is often enough.

### Pattern 3: Split state into separate primitives

If only certain fields drive the effect, store them separately so React can compare them directly.

```js
const [name, setName] = useState('');
const [quantity, setQuantity] = useState(0);

useEffect(() => {
  console.log(name, quantity);
}, [name, quantity]); // stable primitives, no loop
```

This is often the right architectural fix.

### Pattern 4: Serialize to a stable string (use sparingly)

```js
useEffect(() => {
  console.log('ingredients changed');
}, [JSON.stringify(ingredients)]);
```

Works, but `JSON.stringify` runs on every render, ordering can be inconsistent, and it silently drops `undefined`/functions. Only use for small, plain, infrequently-changing objects.

### Pattern 5: `useRef` deep-comparison wrapper

```js
function useDeepCompareMemo(value) {
  const ref = useRef();
  if (JSON.stringify(ref.current) !== JSON.stringify(value)) {
    ref.current = value;
  }
  return ref.current;
}

const stableIngredients = useDeepCompareMemo(ingredients);

useEffect(() => {
  console.log('ingredients deeply changed');
}, [stableIngredients]); // only fires when content differs
```

This gives you a referentially stable value that only changes when the content changes. The community library [`use-deep-compare-effect`](https://github.com/kentcdodds/use-deep-compare-effect) packages this pattern cleanly if you need it frequently.

---

## Which pattern when

| Situation | Reach for |
|---|---|
| Effect should run once on mount | `[]` empty dep array |
| You care about a single measurable field (length, id) | Derived primitive in deps |
| Small, plain, serializable object | `JSON.stringify` or `useDeepCompareMemo` |
| Object has many fields but only a few drive the effect | Split into separate `useState` calls |
| Complex nested objects, repeated across the codebase | `use-deep-compare-effect` |

**Root advice:** don't put an object or array in the dep array unless you control its reference (e.g., it comes from `useRef`, `useMemo`, or a stable context value). If you don't control the reference, depend on a primitive derived from it instead.
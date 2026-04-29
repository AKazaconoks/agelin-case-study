<!-- before / react-pro / react-pro-3-useeffect-infinite-loop-object / run 1 -->

**Duration**: 60.9s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 60.94s > 60s

---
Here's the answer from the `react-pro` agent:

---

## Why You're Getting an Infinite Loop

The core issue is how JavaScript (and React) compares values. React uses **`Object.is()`** (strict reference equality) to compare dependency array values between renders. For primitives like numbers and strings, this works intuitively:

```js
Object.is(1, 1)       // true  — same value
Object.is('a', 'a')   // true  — same value
```

But for objects and arrays, `Object.is()` compares **references**, not contents:

```js
Object.is({}, {})     // false — different objects in memory
Object.is([], [])     // false — different arrays in memory
```

So your loop works like this:

1. Component renders, `ingredients` is `{}`
2. `useEffect` runs, calls `setIngredients({})` — a **new** `{}` object
3. React sees the dependency changed (`{}` old ref !== `{}` new ref), so it re-renders
4. Go to step 2, repeat forever

---

## Solutions and Correct Patterns

### 1. Ask yourself: do you actually need the dependency?

The most common cause of this bug is a misunderstanding of what the dependency array means. If your effect does not *read* the state value, don't put it in the array.

```js
// WRONG: sets obj but doesn't need to read it as a dependency
useEffect(() => {
  setIngredients({});
}, [ingredients]); // ingredients is not used inside the effect

// CORRECT: if the effect doesn't depend on the old value, omit it
useEffect(() => {
  setIngredients({});
}, []); // runs once on mount
```

---

### 2. Use the functional updater form of setState

If your effect depends on the *previous* state value, use the functional updater so you don't need to list the state variable as a dependency at all:

```js
useEffect(() => {
  setIngredients(prev => ({
    ...prev,
    newField: 'value',
  }));
}, []); // no dependency on `ingredients` needed
```

---

### 3. Stabilize the reference with `useMemo` or define objects outside the component

If you need a stable object or array reference, memoize it so the reference only changes when the underlying data changes:

```js
import { useState, useEffect, useMemo } from 'react';

function RecipeComponent({ rawIngredients }) {
  const ingredients = useMemo(
    () => ({ ...rawIngredients }),
    [rawIngredients]
  );

  useEffect(() => {
    console.log('Ingredients changed:', ingredients);
  }, [ingredients]); // safe — reference is stable
}
```

For static objects, define them **outside** the component body so the reference never changes:

```js
const DEFAULT_FILTERS = { page: 1, sortBy: 'name' };

function ProductList() {
  const [filters, setFilters] = useState(DEFAULT_FILTERS);

  useEffect(() => {
    fetchProducts(filters);
  }, [filters]); // safe
}
```

---

### 4. Derive a primitive dependency via serialization

For simple, JSON-serializable objects you can compare a stringified version:

```js
const queryKey = JSON.stringify(query);

useEffect(() => {
  fetchResults(query).then(setResults);
}, [queryKey]); // string comparison — no infinite loop
```

**Caveat:** `JSON.stringify` is not key-order-stable and fails for values containing functions, `undefined`, or circular references. Only use this for simple, flat data.

---

### 5. Use `use-deep-compare-effect` for true deep comparison

When deep equality is genuinely required, use the battle-tested library:

```js
import useDeepCompareEffect from 'use-deep-compare-effect';

function MyComponent({ config }) {
  useDeepCompareEffect(() => {
    applyConfig(config);
  }, [config]); // only runs when config's *contents* change
}
```

---

## Decision Guide

| Situation | Recommended Solution |
|---|---|
| Effect does not read the dependency | Remove it from the array |
| Effect needs previous state to compute next state | Use functional updater `setState(prev => ...)` |
| Dependency is an object created outside the component | Define it outside the component body |
| Dependency is a prop object | Memoize with `useMemo` or destructure to primitives |
| Deep equality is truly required | Use `use-deep-compare-effect` |

---

## Key Takeaway

React's dependency comparison is intentionally shallow and cheap. The dependency array is not a "watch this value for deep changes" mechanism — it is a hint about *which references* the effect closes over. When you find yourself reaching for deep comparison, it is usually a signal to reconsider your state shape or move the computation into render (via `useMemo`) rather than into an effect.
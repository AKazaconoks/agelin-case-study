<!-- after / react-pro / react-pro-1-useeffect-skip-initial-render / run 1 -->

**Duration**: 34.2s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the react-pro agent's answer:

---

## The Problem

`useEffect` always fires after the first render (mount). To replicate `componentDidUpdate` — which skips the initial render — you need to track whether the component has mounted yet.

---

## 1. Inline `useRef` approach

```tsx
import { useEffect, useRef, useState } from "react";

function ComponentDidUpdateFunction() {
  const [count, setCount] = useState(0);
  const isFirstRender = useRef(true);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return; // skip the initial render
    }
    console.log("componentDidUpdateFunction");
  });

  return (
    <div>
      <p>componentDidUpdateFunction: {count} times</p>
      <button onClick={() => setCount(count + 1)}>Click Me</button>
    </div>
  );
}
```

---

## 2. Reusable `useUpdateEffect` custom hook

Extract the pattern for reuse anywhere in your app:

```tsx
// hooks/useUpdateEffect.ts
import { DependencyList, EffectCallback, useEffect, useRef } from "react";

export function useUpdateEffect(
  effect: EffectCallback,
  deps?: DependencyList
): void {
  const isFirstRender = useRef(true);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    return effect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}
```

Usage is a drop-in replacement for `useEffect`:

```tsx
useUpdateEffect(() => {
  console.log("only runs on updates, not on mount");
}, [count]);
```

---

## 3. Why `useRef` and not `useState`

| | `useRef` | `useState` |
|---|---|---|
| Triggers a re-render when mutated | **No** | Yes |
| Persists across renders | Yes | Yes |

Using `useState` would be wrong here: mutating it inside `useEffect` would schedule a re-render, causing `useEffect` to fire again — creating a loop. A ref mutates silently without participating in the render cycle.

---

**Note:** If you already depend on `react-use` or `ahooks`, both ship a `useUpdateEffect` — no need to write your own.
<!-- after / react-pro / react-pro-1-useeffect-skip-initial-render / run 2 -->

**Duration**: 40.4s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the answer from the `react-pro` agent:

---

## Why `useEffect` always runs on mount

`useEffect` is not a direct replacement for `componentDidUpdate` — it is closer to `componentDidMount` + `componentDidUpdate` combined. React **always** runs effects after the first paint, regardless of your dependency array. The dependency array controls *re-runs*, not the *initial* run.

`useRef` is the right tool for a skip-flag because it gives you a mutable container that persists across renders without triggering a re-render when written to — exactly what a "have we mounted yet?" sentinel needs.

---

## 1. Inline solution with `useRef`

```jsx
function ComponentDidUpdateFunction() {
  const [count, setCount] = React.useState(0);
  const isMounted = React.useRef(false);

  React.useEffect(() => {
    if (!isMounted.current) {
      isMounted.current = true;
      return;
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

`isMounted.current` starts as `false`. On the first effect run, it flips to `true` and bails out early. Every subsequent run proceeds normally.

---

## 2. Reusable `useUpdateEffect` custom hook

```ts
// src/hooks/useUpdateEffect.ts
import { useEffect, useRef, DependencyList, EffectCallback } from "react";

/**
 * Identical API to useEffect, but skips the effect on the initial render.
 * Mirrors the behaviour of componentDidUpdate.
 */
export function useUpdateEffect(
  effect: EffectCallback,
  deps?: DependencyList
): void {
  const isMounted = useRef(false);

  useEffect(() => {
    if (!isMounted.current) {
      isMounted.current = true;
      return;
    }
    return effect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}
```

Drop-in usage:

```tsx
useUpdateEffect(() => {
  console.log("only runs on updates, not on mount");
}, [count]);
```

---

## Caveats

**React 18 Strict Mode (dev only):** React intentionally mounts → unmounts → remounts each component. Because the component instance is destroyed on unmount, the ref resets — the second mount still looks like an "initial" render to the hook. No special handling needed.

**Works with any deps shape:** The ref guard is independent of the dependency array. It answers "is this the first time *this component instance* has run the effect?" regardless of what values you pass.

**`useLayoutEffect` variant:** Substitute `useLayoutEffect` for `useEffect` inside the hook if you need synchronous, pre-paint behavior.
<!-- before / react-pro / react-pro-1-useeffect-skip-initial-render / run 3 -->

**Duration**: 64.1s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 64.05s > 60s

---
## Making `useEffect` Skip the Initial Render

### Why `useEffect` Always Runs on Mount

`useEffect` is intentionally designed to run after every render by default, including the first one. This is a deliberate departure from `componentDidUpdate` semantics. The React team made this choice because most effects need to run on mount to set up subscriptions, fetch data, or synchronize with external systems. There is no built-in "skip mount" option in the API itself.

The key insight is that `useEffect` is not a direct replacement for `componentDidUpdate`. It is a unified API that replaces `componentDidMount`, `componentDidUpdate`, and `componentWillUnmount` combined. To replicate the specific "skip initial render" behavior of `componentDidUpdate`, you need to track mount state yourself.

---

### Why `useRef` Is the Right Tool

`useRef` is correct for two reasons:

1. **It persists across renders.** Unlike a regular variable declared inside the component body (which is re-initialized on every render), a ref's `.current` value survives re-renders.
2. **Mutating it does not cause a re-render.** Unlike `useState`, updating `ref.current` is a silent side effect that does not trigger another render cycle.

---

### Solution 1: Canonical Inline Approach

```jsx
import { useState, useEffect, useRef } from 'react';

function ComponentDidUpdateFunction() {
  const [count, setCount] = useState(0);
  const isMountedRef = useRef(false);

  useEffect(() => {
    if (!isMountedRef.current) {
      isMountedRef.current = true;
      return; // skip the initial render
    }

    console.log('componentDidUpdateFunction');
  });

  return (
    <div>
      <p>componentDidUpdateFunction: {count} times</p>
      <button onClick={() => setCount(count + 1)}>Click Me</button>
    </div>
  );
}
```

This also works with a dependency array to watch specific values:

```jsx
useEffect(() => {
  if (!isMountedRef.current) {
    isMountedRef.current = true;
    return;
  }
  console.log('count changed to', count);
}, [count]);
```

---

### Solution 2: Reusable `useUpdateEffect` Custom Hook

For a clean, reusable drop-in replacement for `useEffect` that always skips mount:

```jsx
import { useEffect, useRef } from 'react';

function useUpdateEffect(effect, deps) {
  const isMountedRef = useRef(false);

  useEffect(() => {
    if (!isMountedRef.current) {
      isMountedRef.current = true;
      return;
    }
    // Forward the cleanup function if the effect returns one
    return effect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}
```

**Usage:**

```jsx
function ComponentDidUpdateFunction() {
  const [count, setCount] = useState(0);

  useUpdateEffect(() => {
    console.log('componentDidUpdateFunction');
  }); // no deps = runs on every update, skips mount

  useUpdateEffect(() => {
    console.log('count is now', count);
    return () => console.log('cleanup');
  }, [count]); // with deps = skips mount, fires when count changes

  return (
    <div>
      <p>componentDidUpdateFunction: {count} times</p>
      <button onClick={() => setCount(count + 1)}>Click Me</button>
    </div>
  );
}
```

---

### Important Caveats

**React StrictMode (React 18+):** In development, StrictMode intentionally mounts components twice to surface side-effect bugs. The `isMountedRef` pattern still works correctly since the ref is reset alongside the component on the second mount cycle. This does not occur in production.

**ESLint exhaustive-deps rule:** The `eslint-disable` comment is scoped to the hook's internal `useEffect`. At the call site, the rule still works normally and will warn you about missing dependencies — the desired behavior.

**Don't reach for this by default.** Before using `useUpdateEffect`, ask whether you actually need it. Often the better solution is to guard by value: `if (count === 0) return`. Use `useUpdateEffect` when you genuinely need `componentDidUpdate` semantics — typically when migrating class components.
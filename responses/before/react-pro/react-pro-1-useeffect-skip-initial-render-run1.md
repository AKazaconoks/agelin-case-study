<!-- before / react-pro / react-pro-1-useeffect-skip-initial-render / run 1 -->

**Duration**: 43.3s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
## Skipping `useEffect` on the Initial Render

The canonical approach uses a `useRef` to track whether the component is on its first render. Since refs are mutable and their mutations do not trigger re-renders, they are the right tool for this kind of side-channel bookkeeping.

---

### 1. The Canonical Solution with `useRef`

```jsx
import React, { useState, useEffect, useRef } from 'react';

function ComponentDidUpdateFunction() {
  const [count, setCount] = useState(0);
  const isInitialRender = useRef(true);

  useEffect(() => {
    if (isInitialRender.current) {
      // Flip the flag after the first render, then bail out early.
      isInitialRender.current = false;
      return;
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

**Why `useRef` instead of `useState`?**

- `useRef` gives you a mutable container (`{ current: ... }`) that persists across renders without causing a re-render when mutated.
- If you used `useState` to track the "first render" flag, updating it would trigger an extra render cycle, defeating the purpose.

The flag starts as `true`. After the first time the effect runs, it is immediately flipped to `false`. Every subsequent run of the effect sees `isInitialRender.current === false` and proceeds normally.

---

### 2. Extracting a Reusable `useUpdateEffect` Hook

Once you need this pattern in more than one place, extract it into a custom hook:

```jsx
import { useEffect, useRef } from 'react';

function useUpdateEffect(effect, deps) {
  const isInitialRender = useRef(true);

  useEffect(() => {
    if (isInitialRender.current) {
      isInitialRender.current = false;
      return;
    }

    return effect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}
```

**Usage — identical API to `useEffect`:**

```jsx
function ComponentDidUpdateFunction() {
  const [count, setCount] = useState(0);

  // Runs only when `count` changes, NOT on the initial render.
  useUpdateEffect(() => {
    console.log('count changed to', count);
  }, [count]);

  return (
    <div>
      <p>Count: {count}</p>
      <button onClick={() => setCount(c => c + 1)}>Click Me</button>
    </div>
  );
}
```

Note that `useUpdateEffect` forwards the cleanup return value (`return effect()`), so teardown functions work exactly as they do with `useEffect`.

---

### 3. Important Caveats

**React StrictMode double-invocation (development only)**

In React 18+, `StrictMode` intentionally mounts, unmounts, and remounts every component during development to help catch bugs from missing cleanup. The `isInitialRender` ref is recreated on the simulated remount, so the guard still works correctly from the component's perspective. This behavior is development-only and does not affect production builds.

**Dependency array behavior is unchanged**

| Deps argument | Runs after... |
|---|---|
| Omitted | Every render (except the first) |
| `[]` | Never (skipped on mount, no changes to trigger it after) |
| `[a, b]` | When `a` or `b` changes (except on the initial render) |

Passing `[]` to `useUpdateEffect` is effectively a no-op — if you find yourself writing that, reconsider whether the effect belongs somewhere else.

**Don't replicate `componentDidUpdate` blindly**

React's `useEffect` mental model is *synchronization*, not *lifecycle events*. Before reaching for `useUpdateEffect`, ask whether a more precise dependency array solves the real problem instead.

---

This is the same pattern shipped by well-maintained utility libraries such as `react-use` and `ahooks` (both export `useUpdateEffect`), so if you already use one of those you can use their implementation directly.
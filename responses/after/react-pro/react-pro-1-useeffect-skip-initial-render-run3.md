<!-- after / react-pro / react-pro-1-useeffect-skip-initial-render / run 3 -->

**Duration**: 77.5s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 77.47s > 60s

---
Here's the full answer from the react-pro agent:

---

## The core idea

```
mount  →  isMounted.current === false  →  flip flag, return early
update →  isMounted.current === true   →  run your effect
```

React runs effects **after** every render where a dependency changed — including the first one. The only way to detect "is this the first run?" without causing another render is a `ref`.

---

## Inline solution (single use)

```tsx
function ComponentDidUpdateFunction() {
  const [count, setCount] = React.useState(0);
  const isMounted = React.useRef(false);

  React.useEffect(() => {
    if (!isMounted.current) {
      isMounted.current = true; // silent flag flip — no re-render
      return;
    }

    // Only runs on re-renders, just like componentDidUpdate
    console.log("componentDidUpdate — count:", count);
  }, [count]);

  return (
    <div>
      <p>Count: {count}</p>
      <button onClick={() => setCount((c) => c + 1)}>Click Me</button>
    </div>
  );
}
```

**Why each piece matters:**
- `useRef(false)` creates `{ current: false }` once, persisted across renders. Mutating it does **not** trigger a re-render.
- `isMounted.current = true` on mount is silent — React never notices.
- The `return` early-exits before the real work on that first call.
- The dependency array works exactly as normal.

---

## Reusable custom hook: `useUpdateEffect`

```ts
import { useEffect, useRef, DependencyList, EffectCallback } from "react";

export function useUpdateEffect(
  effect: EffectCallback,
  deps?: DependencyList
): void {
  const isMounted = useRef(false);

  useEffect(() => {
    if (!isMounted.current) {
      isMounted.current = true;
      return; // skip mount
    }

    return effect(); // forward cleanup too
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}
```

Usage:

```tsx
useUpdateEffect(() => {
  console.log("componentDidUpdate — count:", count);
  return () => console.log("cleanup for count:", count);
}, [count]);
```

Open the console, load the page — nothing logged. Click the button — logs appear. Exactly like `componentDidUpdate`.

---

## Dependency array behavior

| `deps` value | Behavior |
|---|---|
| `[count]` | Run when `count` changes (skipping mount) |
| `[a, b]` | Run when either `a` or `b` changes |
| omitted | Run after every re-render (skipping mount) |
| `[]` | **Never runs** — skips mount, no future deps to change |

> **Footgun:** `useUpdateEffect(..., [])` never runs at all. For a once-only post-mount effect, use plain `useEffect(() => { ... }, [])` instead.

---

## Why not a `useState` flag?

```tsx
// BAD — causes an extra render
const [mounted, setMounted] = useState(false);
useEffect(() => { setMounted(true); }, []); // triggers re-render!
```

Setting state inside an effect causes React to re-render. The `ref` approach is silent and costs **zero** extra renders.
<!-- after / react-pro / react-pro-2-usestate-stale-setinterval / run 3 -->

**Duration**: 38.6s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
## Why `time` never goes past 1 — and how to fix it

**Root cause: stale closure**

When `useEffect` runs with an empty dependency array (`[]`), the callback is created exactly once — on the first render. At that moment, `time` is `0`. The `setInterval` callback closes over that initial value and holds onto it forever. Every tick, you are calling `setTime(0 + 1)`, which always sets `time` to `1`. React sees no change after the first update and the display appears frozen.

This is called a **stale closure**: the function "remembers" the value of `time` from when it was created, not the current render's value.

---

### Fix 1 — Functional updater form (recommended)

React's `setState` accepts a function that receives the *current* state value as its argument. This bypasses the closure entirely:

```jsx
function Clock() {
  const [time, setTime] = React.useState(0);

  React.useEffect(() => {
    const timer = window.setInterval(() => {
      setTime(prevTime => prevTime + 1); // prevTime is always current
    }, 1000);
    return () => window.clearInterval(timer);
  }, []); // empty deps is now safe

  return <div>Seconds: {time}</div>;
}
```

The effect still runs only once, the interval is never torn down and recreated, and the counter increments correctly on every tick. This is the idiomatic solution for counters and any "increment the previous value" pattern.

---

### Fix 2 — Add `time` to the dependency array

```jsx
React.useEffect(() => {
  const timer = window.setInterval(() => {
    setTime(time + 1);
  }, 1000);
  return () => window.clearInterval(timer);
}, [time]); // re-run whenever time changes
```

**Trade-off:** every second React tears down the old interval and creates a new one. For a simple counter this is invisible, but if setup/teardown has a cost (WebSocket, animation frame, API subscription) the churn is wasteful. Prefer Fix 1.

---

### Fix 3 — `useRef` for reading the latest value without re-running the effect

```jsx
function Clock() {
  const [time, setTime] = React.useState(0);
  const timeRef = React.useRef(time);

  timeRef.current = time; // keep ref in sync on every render

  React.useEffect(() => {
    const timer = window.setInterval(() => {
      setTime(timeRef.current + 1); // always reads latest value
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  return <div>Seconds: {time}</div>;
}
```

Most useful when the value you need is *not* the state you're updating (e.g. a prop or separate state slice) inside a long-lived callback.

---

### Quick decision guide

| Situation | Best fix |
|---|---|
| Updating state based on its own previous value | Functional updater `setState(prev => ...)` |
| Effect must re-run when a dependency changes anyway | Add it to the deps array |
| Need latest value of a prop/other state in a stable callback | `useRef` mirror pattern |
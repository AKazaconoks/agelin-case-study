<!-- before / react-pro / react-pro-2-usestate-stale-setinterval / run 1 -->

**Duration**: 35.6s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
## Root Cause: Stale Closure

The problem is a **stale closure**. When `useEffect` runs with an empty dependency array `[]`, it executes once after the initial render and closes over the value of `time` at that moment — which is `0`. The `setInterval` callback is created once and permanently holds a reference to that initial `time` value. Every tick, it computes `0 + 1 = 1` and sets state to `1`, so nothing appears to change beyond the first tick.

---

## Solution 1: Functional State Update (Recommended)

Pass an **updater function** to `setTime` instead of a value. React guarantees the updater receives the *current* state at the time of execution, bypassing the stale closure entirely.

```jsx
function Clock() {
  const [time, setTime] = React.useState(0);

  React.useEffect(() => {
    const timer = window.setInterval(() => {
      setTime(prevTime => prevTime + 1); // Always has the latest state
    }, 1000);
    return () => {
      window.clearInterval(timer);
    };
  }, []); // Empty deps is now safe — no external values are closed over

  return <div>Seconds: {time}</div>;
}
```

This is the simplest fix and the preferred approach when next state depends only on previous state.

---

## Solution 2: Include `time` in the Dependency Array

Tell `useEffect` to re-run whenever `time` changes. Each run tears down the old interval and creates a new one that closes over the *fresh* value of `time`.

```jsx
React.useEffect(() => {
  const timer = window.setInterval(() => {
    setTime(time + 1); // `time` is always current because the effect re-runs
  }, 1000);
  return () => window.clearInterval(timer);
}, [time]); // Re-run effect whenever `time` changes
```

This works, but destroys and recreates the interval on every tick, introducing small timing drift. Solution 1 is more efficient.

---

## Solution 3: `useRef` Stable Callback (Advanced)

For callbacks that need access to many pieces of state or props:

```jsx
function Clock() {
  const [time, setTime] = React.useState(0);
  const tickRef = React.useRef();

  // Keep the ref pointing to the latest callback after every render
  tickRef.current = () => setTime(time + 1);

  React.useEffect(() => {
    const timer = window.setInterval(() => {
      tickRef.current(); // Always calls the latest version
    }, 1000);
    return () => window.clearInterval(timer);
  }, []); // Interval is created once and never recreated

  return <div>Seconds: {time}</div>;
}
```

This is the foundation of the popular `useInterval` custom hook and is most valuable when the interval callback depends on frequently-changing values.

---

## Summary

| Solution | How it works | Best for |
|---|---|---|
| Functional updater `setState(prev => ...)` | Reads current state inside the setter | Next state depends only on previous state |
| `[time]` in deps array | Recreates interval on each state change | Simple cases where drift is acceptable |
| `useRef` stable callback | Ref always holds the latest callback | Complex callbacks with many dependencies |

**The golden rule:** if a `useEffect` callback reads a value from the outer scope and that value can change, either include it in the dependency array or use a functional updater/ref to avoid stale closures.
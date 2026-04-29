<!-- after / react-pro / react-pro-2-usestate-stale-setinterval / run 1 -->

**Duration**: 33.0s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
## Why the bug happens: stale closure

When `useEffect` runs with `[]` (empty deps), the callback is created **once**, on the first render. At that moment, `time` is `0`, and the closure captures that value permanently. Every subsequent tick of `setInterval` calls `setTime(0 + 1)` — always setting `time` to `1`. The component re-renders with a new `time` in scope, but the old interval callback never sees it.

This is a **stale closure**: a function that closed over a variable from an earlier render and never gets a fresh reference.

---

## Fix 1 — functional updater form (idiomatic, recommended)

Pass a **function** to `setTime`. React calls it with the **current** state value at update time, bypassing the stale closure entirely.

```js
function Clock() {
  const [time, setTime] = React.useState(0);

  React.useEffect(() => {
    const timer = window.setInterval(() => {
      setTime(prevTime => prevTime + 1); // prevTime is always current
    }, 1000);
    return () => {
      window.clearInterval(timer);
    };
  }, []); // empty deps is now safe — we never read `time` in the effect

  return <div>Seconds: {time}</div>;
}
```

`prevTime => prevTime + 1` doesn't close over any render-scope variable. React supplies the up-to-date value as an argument every time the updater runs.

---

## Fix 2 — `useRef` (when you need to read the latest value for logic)

If the interval callback needs to *read* the latest state to make a decision (not just derive the next value from the previous one), a ref is the right tool.

```js
function Clock() {
  const [time, setTime] = React.useState(0);
  const timeRef = React.useRef(time);

  // Keep the ref in sync with state
  React.useEffect(() => {
    timeRef.current = time;
  }, [time]);

  React.useEffect(() => {
    const timer = window.setInterval(() => {
      if (timeRef.current < 10) {   // always reads the latest value
        setTime(t => t + 1);
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  return <div>Seconds: {time}</div>;
}
```

A ref is a mutable box that lives outside the render cycle. Reading `ref.current` never goes stale because it's a stable object reference, not a closure variable.

---

## Quick mental model

| Approach | When to use |
|---|---|
| `setState(prev => next)` | Next value depends only on the previous value (counters, toggles, appending to arrays) |
| `useRef` | Callback needs to *read* latest state/props to branch on it |
| Add variable to `useEffect` deps | When you want the interval to restart every time the value changes |

---

**Root cause in two lines:**
```
First render:  time = 0  →  interval closes over 0
Second render: time = 1  →  interval still holds 0  ← stale!
```

The functional updater `setTime(prev => prev + 1)` sidesteps this completely — the callback never reads `time` from the surrounding scope; React injects the fresh value as an argument.
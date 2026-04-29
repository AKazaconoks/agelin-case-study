<!-- before / react-pro / react-pro-2-usestate-stale-setinterval / run 3 -->

**Duration**: 48.2s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here's the answer from the `react-pro` agent:

---

## Why Your Clock Stops at 1: The Stale Closure Problem

### 1. Why the Bug Occurs (Stale Closure)

When your `useEffect` runs with an empty dependency array `[]`, it executes **once** after the first render and captures a **snapshot** of every variable in its scope at that moment — this is what a "closure" means.

At mount time, `time` is `0`. Every second the interval fires and runs `setTime(0 + 1)`, which always sets state to `1`. React bails out of re-rendering when new state equals current state, so you're stuck at `1` forever.

---

### 2. The Cleanest Fix: Functional Updater Form

Use the **callback form** of `setTime`. React passes the actual current state as the argument, bypassing the stale closure entirely:

```js
function Clock() {
  const [time, setTime] = React.useState(0);

  React.useEffect(() => {
    const timer = window.setInterval(() => {
      setTime(prevTime => prevTime + 1); // Always receives the real current value
    }, 1000);
    return () => {
      window.clearInterval(timer);
    };
  }, []); // Empty deps array is now safe

  return <div>Seconds: {time}</div>;
}
```

This is the **recommended approach** — the interval is created once, and the functional updater ensures each tick operates on fresh state.

---

### 3. Alternative Approaches

#### Option A: Add `time` to the Dependency Array

```js
React.useEffect(() => {
  const timer = window.setInterval(() => {
    setTime(time + 1); // Now "time" is always current
  }, 1000);
  return () => window.clearInterval(timer);
}, [time]); // Re-runs every second, re-creating the interval
```

**Caveat:** This tears down and re-creates the interval every second. Fine for a simple counter, but wasteful for expensive setups (WebSockets, etc.).

#### Option B: `useRef` Mutable Callback (for complex cases)

```js
function useInterval(callback, delay) {
  const savedCallback = React.useRef();

  React.useEffect(() => {
    savedCallback.current = callback;
  }, [callback]);

  React.useEffect(() => {
    if (delay === null) return;
    const timer = setInterval(() => savedCallback.current(), delay);
    return () => clearInterval(timer);
  }, [delay]);
}

function Clock() {
  const [time, setTime] = React.useState(0);
  useInterval(() => setTime(time + 1), 1000);
  return <div>Seconds: {time}</div>;
}
```

The `ref` acts as a mutable container — updated each render with a fresh closure, but the interval itself is only created once.

---

### Summary

| Approach | Re-creates interval? | Best for |
|---|---|---|
| Functional updater `setState(prev => ...)` | No | Simple counter/accumulator patterns |
| `time` in dependency array | Yes (every tick) | Simple cases, acceptable overhead |
| `useRef` mutable callback | No | Complex callbacks with many dependencies |

**Golden rule:** Any value from the component scope used inside a `useEffect` callback must either be listed in the dependency array, or avoided via patterns like the functional updater. Enable `eslint-plugin-react-hooks` with the `exhaustive-deps` rule to catch these automatically.
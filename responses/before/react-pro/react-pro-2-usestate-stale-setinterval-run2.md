<!-- before / react-pro / react-pro-2-usestate-stale-setinterval / run 2 -->

**Duration**: 46.6s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
## The Stale Closure Problem in `useEffect` + `setInterval`

This is a very common React Hooks gotcha. You are running into what is called a **stale closure**.

---

### 1. Why This Happens

When your `useEffect` runs, it captures (closes over) the value of `time` **at the moment the effect was first created** — which is `0`. Because you passed an empty dependency array `[]`, React only runs that effect once, on mount. The `setInterval` callback therefore holds a permanent reference to that initial snapshot of `time`, so every tick it evaluates `time + 1` as `0 + 1 = 1`, and the state never advances beyond `1`.

This is not a React bug — it is fundamental JavaScript closure behavior.

---

### 2. Recommended Fix: Functional Updater Form

Use the **functional form of `setState`**. Instead of passing the next value directly, pass a function that receives the **current, up-to-date state** as its argument. React guarantees this argument is always fresh.

```jsx
function Clock() {
  const [time, setTime] = React.useState(0);

  React.useEffect(() => {
    const timer = window.setInterval(() => {
      setTime(currentTime => currentTime + 1); // Always gets latest value
    }, 1000);
    return () => window.clearInterval(timer);
  }, []); // Empty array is now safe

  return <div>Seconds: {time}</div>;
}
```

`setTime(t => t + 1)` does not read `time` from the outer scope at all — React passes the latest state directly into the updater function.

---

### 3. Alternative Fix: `useRef`

If you need to **read** (not just update) the latest state inside your interval:

```jsx
function Clock() {
  const [time, setTime] = React.useState(0);
  const timeRef = React.useRef(time);
  timeRef.current = time; // Keep ref in sync on every render

  React.useEffect(() => {
    const timer = window.setInterval(() => {
      if (timeRef.current >= 10) { window.clearInterval(timer); return; }
      setTime(timeRef.current + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  return <div>Seconds: {time}</div>;
}
```

A `ref`'s `.current` is mutable and not subject to closure staleness.

---

### 4. Key Concepts

**Why not just add `time` to the dependency array?**
It technically works, but it creates and destroys a new interval every second — wasteful and prone to timing bugs.

**`useInterval` custom hook (production pattern)**

For complex scenarios, Dan Abramov's `useInterval` hook is the canonical solution:

```jsx
function useInterval(callback, delay) {
  const savedCallback = React.useRef(callback);
  React.useLayoutEffect(() => { savedCallback.current = callback; }, [callback]);
  React.useEffect(() => {
    const timer = setInterval(() => savedCallback.current(), delay);
    return () => clearInterval(timer);
  }, [delay]);
}

function Clock() {
  const [time, setTime] = React.useState(0);
  useInterval(() => setTime(t => t + 1), 1000);
  return <div>Seconds: {time}</div>;
}
```

---

### Summary

| Approach | When to Use |
|---|---|
| Functional updater `setState(s => s + 1)` | Simplest case — derive next state from current state |
| `useRef` mirror | Need to *read* latest state inside the callback |
| `useInterval` custom hook | Production use, multiple dependencies, reusability |

**The functional updater is the right tool for your specific example.**
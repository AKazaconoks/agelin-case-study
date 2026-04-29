<!-- after / react-pro / react-pro-2-usestate-stale-setinterval / run 2 -->

**Duration**: 37.0s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
## Root cause — stale closure

`useEffect(() => { ... }, [])` runs **once**, at mount. The callback passed to `setInterval` closes over `time` as it was at that moment: `0`. Every tick calls `setTime(0 + 1)`, which sets state to `1`. React bails out after the first update because the value didn't change. The interval **never** reads the current value.

---

## Fix 1 — functional updater (preferred for simple counters)

When you only need to *transform* state (not read it), pass a function to the setter. React calls it with the **current** value, bypassing the stale closure entirely.

```js
function Clock() {
  const [time, setTime] = React.useState(0);

  React.useEffect(() => {
    const timer = window.setInterval(() => {
      setTime(t => t + 1); // t is always the latest value
    }, 1000);
    return () => window.clearInterval(timer);
  }, []); // empty deps is now correct

  return <div>Seconds: {time}</div>;
}
```

---

## Fix 2 — `useRef` for callbacks that need to read state/props

If the interval callback needs to *read* current state or props, store the latest callback in a ref so the interval always invokes the fresh version:

```js
function Clock() {
  const [time, setTime] = React.useState(0);
  const callbackRef = React.useRef();

  // Sync the ref every render
  callbackRef.current = () => {
    setTime(time + 1); // safely reads current `time`, props, etc.
  };

  React.useEffect(() => {
    const timer = window.setInterval(() => {
      callbackRef.current();
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  return <div>Seconds: {time}</div>;
}
```

---

## Quick decision guide

| Situation | Use |
|---|---|
| Only incrementing / toggling (no read needed) | `setState(prev => ...)` |
| Need to read current state, props, or derived values inside the tick | `useRef` callback pattern |

---

## The trap to avoid

Don't add `time` to the effect's dependency array as a naive fix:

```js
// Creates a brand-new interval every second — wasteful and prone to drift
React.useEffect(() => {
  const timer = window.setInterval(() => {
    setTime(time + 1);
  }, 1000);
  return () => window.clearInterval(timer);
}, [time]); // ❌ interval torn down and recreated on every tick
```

This technically works but degrades `setInterval` into a chained `setTimeout`, which can miss ticks under load.
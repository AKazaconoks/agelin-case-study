<!-- before / react-pro / react-pro-1-useeffect-skip-initial-render / run 2 -->

**Duration**: 61.0s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 61.01s > 60s

---
## Skipping the Initial Render in `useEffect`

The core issue is that `useEffect` has no built-in equivalent to `componentDidUpdate`'s behavior of skipping the first call. However, you can replicate it reliably using a `useRef` to track whether the component has mounted.

---

### 1. Primary Solution: Using `useRef` to Track Mount State

A `ref` is the right tool here because it persists across renders without causing re-renders when mutated, and its `.current` value is synchronously available during the effect.

```jsx
function ComponentDidUpdateFunction() {
  const [count, setCount] = React.useState(0);
  const isInitialRender = React.useRef(true);

  React.useEffect(() => {
    if (isInitialRender.current) {
      isInitialRender.current = false;
      return; // Skip the effect on the initial render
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

**How it works:**
1. `isInitialRender` starts as `true`.
2. On the first render, the effect fires, sees the flag is `true`, flips it to `false`, and returns early.
3. On every subsequent render (i.e., every update), the flag is `false`, so the effect body executes normally.

---

### 2. Extracting It into a Reusable Custom Hook

```jsx
import { useRef, useEffect } from 'react';

function useUpdateEffect(effect, deps) {
  const isInitialRender = useRef(true);

  useEffect(() => {
    if (isInitialRender.current) {
      isInitialRender.current = false;
      return;
    }

    return effect(); // Support cleanup functions returned by the effect
  }, deps);
}
```

**Usage:**

```jsx
function ComponentDidUpdateFunction() {
  const [count, setCount] = React.useState(0);

  useUpdateEffect(() => {
    console.log("This only runs on updates, not on initial render.");
    console.log("Current count:", count);

    return () => {
      console.log("Cleanup for count:", count);
    };
  }, [count]);

  return (
    <div>
      <p>Count: {count}</p>
      <button onClick={() => setCount(count + 1)}>Click Me</button>
    </div>
  );
}
```

This hook is functionally identical to `useEffect` in every other way — it accepts an optional dependency array and correctly forwards any cleanup function.

---

### 3. Important Caveats

**Dependency array is still required for precision.** The `useRef` trick only handles skipping the first run. You still need a dependency array to control *which updates* trigger the effect:

```jsx
// Runs after every update (any state or prop change)
useUpdateEffect(() => { console.log("Any update"); });

// Runs only when `count` changes, and never on mount
useUpdateEffect(() => { console.log("count changed to", count); }, [count]);
```

**React 18 Strict Mode double-invocation.** In development, React intentionally mounts, unmounts, and remounts components. The `useRef` flag handles this correctly — the effect will be skipped on both mount calls — but ensure your cleanup function is idempotent.

**Consider if a dependency array alone is sufficient.** Before reaching for this workaround, ask whether restructuring state initialization or moving logic into an event handler might be cleaner. `useRef` is the right answer specifically when you need to suppress the effect on mount while still running it on subsequent updates.

---

### Complete Side-by-Side Demo

```jsx
// Class component (reference behavior)
class ComponentDidUpdateClass extends React.Component {
  constructor(props) {
    super(props);
    this.state = { count: 0 };
  }

  componentDidUpdate() {
    console.log("componentDidUpdateClass"); // Never logs on mount
  }

  render() {
    return (
      <div>
        <p>Class: {this.state.count}</p>
        <button onClick={() => this.setState({ count: this.state.count + 1 })}>
          Click Me
        </button>
      </div>
    );
  }
}

// Function component — identical behavior
function ComponentDidUpdateFunction() {
  const [count, setCount] = useState(0);

  useUpdateEffect(() => {
    console.log("componentDidUpdateFunction"); // Never logs on mount
  }, [count]);

  return (
    <div>
      <p>Function: {count}</p>
      <button onClick={() => setCount(count + 1)}>Click Me</button>
    </div>
  );
}
```

Both components produce identical console behavior: silent on mount, logging on every subsequent state update.
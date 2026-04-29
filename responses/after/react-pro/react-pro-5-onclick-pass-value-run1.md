<!-- after / react-pro / react-pro-5-onclick-pass-value / run 1 -->

**Duration**: 38.6s
**Strict pass**: false
**Timed out**: false
**Failure reason**: assertion failed

---
Here is the answer from the react-pro agent:

---

## Why the current code doesn't work

`onClick` always receives the browser's event object as its first argument. Setting a `value` prop on a `<th>` does nothing useful — `<th>` is not a form element, so the browser ignores it. `handleSort` receives the event, not `column`.

---

## The fix: wrap the handler in an arrow function

The cleanest modern solution is an inline arrow function that closes over the variable you want:

```jsx
<th onClick={() => handleSort(column)}>{column}</th>
```

The arrow function is called by the browser (receiving the event), and *it* calls `handleSort` with the value you actually care about. You can still access the event too if you need it:

```jsx
<th onClick={(e) => handleSort(column, e)}>{column}</th>
```

---

## Complete modern example (functional component)

```tsx
import React, { useState } from "react";

interface SortableHeaderProps {
  columns: string[];
}

export function SortableHeader({ columns }: SortableHeaderProps) {
  const [sortedBy, setSortedBy] = useState<string | null>(null);

  function handleSort(column: string) {
    console.log("sorting by", column);
    setSortedBy(column);
  }

  return (
    <table>
      <thead>
        <tr>
          {columns.map((column) => (
            <th
              key={column}
              onClick={() => handleSort(column)}
              aria-sort={sortedBy === column ? "ascending" : "none"}
              style={{ cursor: "pointer" }}
            >
              {column}
            </th>
          ))}
        </tr>
      </thead>
    </table>
  );
}
```

---

## The curried handler alternative

Instead of an inline arrow, you can write a function that *returns* a function. This keeps JSX less noisy when the callback body is longer:

```tsx
function handleSort(column: string) {
  return function () {
    console.log("sorting by", column);
    setSortedBy(column);
  };
}

// JSX becomes:
<th key={column} onClick={handleSort(column)}>{column}</th>
```

Both are equivalent. The arrow-inline form is slightly more readable for short callbacks; the curried form scales better when the handler body is several lines.

---

## The class-based fix (for legacy context)

```jsx
renderColumns() {
  return this.props.defaultColumns.map((column) => (
    <th key={column} onClick={() => this.handleSort(column)}>
      {column}
    </th>
  ));
}
```

`bind` in render also works but is stylistically noisy:

```jsx
onClick={this.handleSort.bind(this, column)}
```

---

## Performance considerations

**Does re-creating the arrow function on every render matter?**

In the vast majority of cases: **no**. Creating a small closure is cheap. Do not reach for `useCallback` or `useMemo` here unless a profiler shows a real problem.

When it *can* matter:
- The list has hundreds of rows and the parent re-renders very frequently.
- Each `<th>` is wrapped in a `React.memo`-ized component — a new function reference on every render defeats the memo.

---

## Key takeaways

| Approach | Syntax | When to use |
|---|---|---|
| Inline arrow | `onClick={() => fn(val)}` | Default choice, always readable |
| Curried handler | `onClick={fn(val)}` where `fn` returns a fn | Long callback bodies |
| `bind` in render | `onClick={fn.bind(this, val)}` | Legacy class components only |
| `useCallback` + memoized map | see above | Large memoized lists with profiler evidence |
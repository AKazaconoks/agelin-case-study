<!-- after / react-pro / react-pro-5-onclick-pass-value / run 3 -->

**Duration**: 63.9s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 63.94s > 60s

---
Here's the full answer from the react-pro agent:

---

## Why the current code does not work

When you write `onClick={that.handleSort}`, React calls `handleSort` with the **synthetic event object** — not the `<th>`'s `value` prop. The `value` attribute on a `<th>` is not a standard HTML attribute and React does not forward it as a callback argument. The event object is what always arrives as the first argument to any React event handler.

In other words, `<th value={column} onClick={that.handleSort}>` does **not** cause React to call `handleSort(column)`. It calls `handleSort(event)`, and `event` is the `SyntheticMouseEvent` you see in the console.

---

## Approach 1 — `.bind()` (compatible with old class-component code)

`.bind()` lets you partially apply a function: the first argument after `thisArg` becomes the first argument the handler receives, and the event is appended after it.

```jsx
var HeaderRows = React.createClass({
  handleSort: function (value, event) {
    // 'value' is the column string; 'event' is the SyntheticMouseEvent
    console.log(value);
  },
  render: function () {
    return (
      <tr>
        {this.props.defaultColumns.map(function (column) {
          return (
            <th key={column} onClick={this.handleSort.bind(this, column)}>
              {column}
            </th>
          );
        }, this)}
      </tr>
    );
  },
});
```

**Downside:** `.bind()` inside `render` creates a new function reference on every render, which forces `PureComponent` / `React.memo` children to re-render even when nothing changed.

---

## Approach 2 — Inline arrow function

```jsx
class HeaderRows extends React.Component {
  handleSort(value) {
    console.log(value);
  }

  render() {
    return (
      <tr>
        {this.props.defaultColumns.map((column) => (
          <th key={column} onClick={() => this.handleSort(column)}>
            {column}
          </th>
        ))}
      </tr>
    );
  }
}
```

**Downside:** Same as `.bind()` — `() => this.handleSort(column)` is a new function on every render. Fine for small/static lists; avoid for large virtualized lists.

---

## Approach 3 — `data-*` attribute read from `event.currentTarget`

Avoids per-row closures entirely. Every row shares the **same** handler reference.

```jsx
class HeaderRows extends React.Component {
  handleSort = (event) => {
    const value = event.currentTarget.dataset.column;
    console.log(value);
  };

  render() {
    return (
      <tr>
        {this.props.defaultColumns.map((column) => (
          <th key={column} data-column={column} onClick={this.handleSort}>
            {column}
          </th>
        ))}
      </tr>
    );
  }
}
```

**Caveat:** `dataset` values are always strings. Parse/convert if your column identifier is a number or object.

---

## Approach 4 — Modern functional component with hooks (recommended)

```tsx
// src/components/HeaderRows.tsx
import React, { useCallback, memo } from "react";

interface ThCellProps {
  column: string;
  onSort: (column: string) => void;
}

// Memoised so it only re-renders when its own props change
const ThCell = memo(function ThCell({ column, onSort }: ThCellProps) {
  const handleClick = useCallback(() => onSort(column), [column, onSort]);
  return <th onClick={handleClick}>{column}</th>;
});

interface HeaderRowsProps {
  defaultColumns: string[];
  externalColumns: [string, ...unknown[]][];
  onSort: (column: string) => void;
}

export const HeaderRows = memo(function HeaderRows({
  defaultColumns,
  externalColumns,
  onSort,
}: HeaderRowsProps) {
  return (
    <tr>
      {defaultColumns.map((column) => (
        <ThCell key={column} column={column} onSort={onSort} />
      ))}
      {externalColumns.map(([name]) => (
        <th key={name}>{name}</th>
      ))}
    </tr>
  );
});
```

In the parent, stabilise the callback with `useCallback`:

```tsx
const handleSort = useCallback((column: string) => {
  console.log("sort by", column);
}, []);

<HeaderRows defaultColumns={COLUMNS} externalColumns={EXTERNAL} onSort={handleSort} />
```

---

## Performance summary

| Approach | New fn per render? | Works with `React.memo`? | Notes |
|---|---|---|---|
| `.bind()` in render | Yes | No | Avoid in hot paths |
| Inline arrow `() =>` | Yes | No | Fine for small lists |
| `data-*` attribute | No | Yes | Values become strings |
| `useCallback` + `memo` | No (stable ref) | Yes | Recommended for large lists |

**Rule of thumb:** Do not reach for `React.memo` / `useCallback` first. Profile with React DevTools Profiler, identify the component that re-renders needlessly, then apply memoisation only there.

---

## Key takeaways

1. React handlers always receive the **event object** — `value` on a `<th>` is not forwarded automatically.
2. Pass the column through a **closure** (arrow/bind), a **`data-*` attribute**, or by **lifting the callback** as a prop.
3. For new code, use **functional components + hooks**. Stabilise callbacks with `useCallback` only when profiling shows an actual re-render problem.
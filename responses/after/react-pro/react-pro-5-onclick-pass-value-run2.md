<!-- after / react-pro / react-pro-5-onclick-pass-value / run 2 -->

**Duration**: 56.4s
**Strict pass**: false
**Timed out**: false
**Failure reason**: assertion failed

---
Here is the full answer from the `react-pro` agent:

---

## Why the Current Code Doesn't Work

The `onClick` handler receives a **synthetic event object** as its first (and only) argument automatically. When you write `onClick={that.handleSort}`, React calls `handleSort(event)` — not `handleSort(column)`. The `value` prop you placed on the `<th>` element is just a DOM attribute; it does not get forwarded to your click handler automatically.

To pass `column` to the handler, you need to wrap the call in a function that closes over `column` and forwards it explicitly.

---

## Approach 1: Inline Arrow Function (Simplest)

```jsx
<th onClick={() => this.handleSort(column)}>{column}</th>
```

**How it works:** The arrow function is the actual click handler. React calls it with the event, but you ignore the event and call `handleSort` yourself with `column` captured from the outer scope.

Full class component example:

```jsx
var HeaderRows = React.createClass({
  handleSort: function (value) {
    console.log(value); // logs the column string
  },
  render: function () {
    return (
      <tr>
        {this.props.defaultColumns.map(function (column) {
          return (
            <th key={column} onClick={() => this.handleSort(column)}>
              {column}
            </th>
          );
        }, this)}
      </tr>
    );
  },
});
```

**Caveat:** A new function object is created on every render for every `<th>`. For small lists this is fine. See the Performance section below for when it matters.

---

## Approach 2: `.bind()` in the JSX

```jsx
<th key={column} onClick={this.handleSort.bind(this, column)}>
  {column}
</th>
```

`Function.prototype.bind(thisArg, ...args)` returns a new function. When React calls it with the event, the event arrives as the *last* argument, so your handler receives `(column, event)`. If you only declare `handleSort(value)`, you just get the column — the event is silently ignored.

```jsx
handleSort: function (value, event) {
  // value  => the column string you passed via bind
  // event  => the SyntheticMouseEvent (available if you need it)
  console.log(value);
},
```

---

## Approach 3: `data-*` Attribute (Zero Extra Functions)

Read the value back from the DOM node via the event object. This avoids creating any new function during render.

```jsx
handleSort: function (event) {
  console.log(event.currentTarget.dataset.column);
},
render: function () {
  return (
    <tr>
      {this.props.defaultColumns.map(function (column) {
        return (
          <th key={column} data-column={column} onClick={this.handleSort}>
            {column}
          </th>
        );
      }, this)}
    </tr>
  );
},
```

**Trade-offs:** No extra allocations per render. Values become strings (fine for column names, bad for objects/numbers needing type fidelity).

---

## Approach 4: Extract a Child Component (Best for Performance)

```jsx
class SortableHeader extends React.Component {
  constructor(props) {
    super(props);
    this.handleClick = this.handleClick.bind(this);
  }

  handleClick() {
    this.props.onSort(this.props.column);
  }

  render() {
    return <th onClick={this.handleClick}>{this.props.column}</th>;
  }
}

class HeaderRows extends React.Component {
  handleSort(value) {
    console.log(value);
  }

  render() {
    return (
      <tr>
        {this.props.defaultColumns.map((column) => (
          <SortableHeader key={column} column={column} onSort={this.handleSort} />
        ))}
      </tr>
    );
  }
}
```

`handleClick` is bound once per `SortableHeader` instance, not on every render of the parent.

---

## Modern Functional Component with Hooks

```tsx
import React, { useCallback, memo } from "react";

const SortableTh = memo(function SortableTh({ column, onSort }) {
  const handleClick = useCallback(() => onSort(column), [column, onSort]);
  return <th onClick={handleClick}>{column}</th>;
});

function HeaderRows({ defaultColumns, externalColumns, onSort }) {
  const handleSort = useCallback((column) => {
    console.log(column);
    onSort?.(column);
  }, [onSort]);

  return (
    <tr>
      {defaultColumns.map((column) => (
        <SortableTh key={column} column={column} onSort={handleSort} />
      ))}
      {externalColumns.map((column) => (
        <th key={column[0]}>{column[0]}</th>
      ))}
    </tr>
  );
}
```

---

## Performance Comparison

| Approach | New function per render? | Notes |
|---|---|---|
| Inline arrow in JSX | Yes, one per item | Fine for lists < ~200 rows |
| `.bind()` in JSX | Yes, one per item | Same cost as arrow |
| `data-*` attribute | No | Truly zero allocation; values are strings only |
| Extracted child + `useCallback` | No (after mount) | Recommended when child is expensive or prop stability matters |

**Practical rule:** Reach for `React.memo` + `useCallback` only after you've measured a real slowdown in the React DevTools Profiler.

---

## Quick Reference

```jsx
// Option A — arrow function (recommended for most cases)
<th onClick={() => handleSort(column)}>{column}</th>

// Option B — bind
<th onClick={handleSort.bind(this, column)}>{column}</th>

// Option C — data attribute (stable reference, string values only)
<th data-column={column} onClick={handleSort}>{column}</th>
```
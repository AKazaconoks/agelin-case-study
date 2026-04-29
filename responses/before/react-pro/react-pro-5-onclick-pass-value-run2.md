<!-- before / react-pro / react-pro-5-onclick-pass-value / run 2 -->

**Duration**: 55.5s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the answer from the react-pro agent:

---

## React onClick: How to Pass a Value to an Event Handler

### Why You're Seeing a SyntheticEvent Instead of Your Value

The root cause is a misunderstanding of how React event handlers work. When you write:

```jsx
<th onClick={that.handleSort}>
```

React calls `handleSort` with the **SyntheticEvent object** as the first argument — not the `value` prop you set on the element. The `value` attribute on a `<th>` is not a standard HTML attribute and React does not forward it to your handler automatically.

---

### Approach 1: Inline Arrow Function (Most Common, Simplest)

```jsx
var HeaderRows = React.createClass({
  handleSort: function(value) {
    console.log(value); // logs the column string, not the event
  },
  render: function() {
    var that = this;
    return (
      <tr>
        {this.props.defaultColumns.map(function(column) {
          return (
            <th key={column} onClick={function() { that.handleSort(column); }}>
              {column}
            </th>
          );
        })}
      </tr>
    );
  }
});
```

If you also need the event, accept both: `onClick={function(e) { that.handleSort(column, e); }}`

---

### Approach 2: `.bind()`

Arguments passed to `.bind()` are prepended; React still appends the event as the last parameter:

```jsx
handleSort: function(value, event) {
  console.log(value);  // the column
  console.log(event);  // the SyntheticEvent, if you need it
},

// in render:
<th key={column} onClick={that.handleSort.bind(that, column)}>
```

---

### Approach 3: Data Attributes (Zero Overhead, Strings Only)

Store the value on the DOM element and read it from `event.currentTarget.dataset`. No new function is created per render — the trade-off is dataset values are always strings.

```jsx
handleSort: function(event) {
  var value = event.currentTarget.dataset.column;
  console.log(value);
},

// in render:
<th key={column} data-column={column} onClick={that.handleSort}>
```

---

### Approach 4: Extracted Child Component (Best for Performance at Scale)

```jsx
function SortableColumn({ column, onSort }) {
  function handleClick() {
    onSort(column);
  }
  return <th onClick={handleClick}>{column}</th>;
}
```

---

### Modern Functional Component Equivalents

```jsx
import React, { useCallback } from 'react';

// Inline arrow (fine for most use cases)
function HeaderRowsArrow({ defaultColumns, onSort }) {
  return (
    <tr>
      {defaultColumns.map((column) => (
        <th key={column} onClick={() => onSort(column)}>{column}</th>
      ))}
    </tr>
  );
}

// Extracted child + useCallback for optimized large lists
const SortableHeader = React.memo(function SortableHeader({ column, onSort }) {
  const handleClick = useCallback(() => onSort(column), [onSort, column]);
  return <th onClick={handleClick}>{column}</th>;
});
```

---

### Performance Considerations

| Approach | New function per render? | Notes |
|---|---|---|
| Inline arrow `() => fn(val)` | Yes, one per item | Fine for most apps |
| `.bind(ctx, val)` | Yes, one per item | Same overhead as inline arrow |
| Data attribute | No | Works for strings only |
| Extracted child component | No (in the child) | Best scalability with `React.memo` + `useCallback` |

Inline arrow functions in render only matter when **both**: (1) the list is large (hundreds+ items) and (2) the parent re-renders very frequently. For typical column headers or navigation, the difference is unmeasurable — start with the inline arrow and optimise only when profiling confirms a real problem.

---

### Quick Fix for Your Original Code

```jsx
// Before (receives SyntheticEvent):
<th value={column} onClick={that.handleSort}>{column}</th>

// After (passes column directly):
<th key={column} onClick={function() { that.handleSort(column); }}>{column}</th>
```

Also: always add a `key` prop when rendering lists — React uses it for efficient DOM reconciliation and will warn in the console if it is missing.
<!-- before / react-pro / react-pro-5-onclick-pass-value / run 1 -->

**Duration**: 73.9s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 73.85s > 60s

---
Here is the react-pro agent's answer:

---

## Why the Current Code Doesn't Work

The `onClick` prop expects a **function reference**, and React calls that function with one argument: the `SyntheticEvent` object. When you write:

```jsx
<th value={column} onClick={that.handleSort}>
```

Two things go wrong:

1. `handleSort` is called with the `SyntheticEvent`, not the `value` attribute. The `value` attribute on a `<th>` is not standard HTML — React does not forward it as a handler argument.
2. Even if `value` were a valid attribute, `onClick` has no mechanism to pass DOM attribute values into your handler.

The core misunderstanding is the difference between **passing a reference** (`onClick={handler}`) and **passing the result of a call** (`onClick={handler(value)}`). The latter executes immediately during render and gives `onClick` whatever the function returns — usually `undefined`.

---

## Solution 1: Using `.bind()`

```jsx
var HeaderRows = React.createClass({
  handleSort: function(value, event) {
    console.log(value); // the column
  },
  render: function () {
    var that = this;
    return (
      <tr>
        {this.props.defaultColumns.map(function (column) {
          return (
            <th onClick={that.handleSort.bind(that, column)} key={column}>
              {column}
            </th>
          );
        })}
      </tr>
    );
  }
});
```

`.bind(thisArg, ...presetArgs)` returns a new function. When React calls it with the event, the signature becomes `handleSort(column, event)` — your preset argument comes first.

---

## Solution 2: Inline Arrow Function

```jsx
<th onClick={() => this.handleSort(column)} key={column}>
  {column}
</th>
```

Most readable approach. A new function is created on every render, but this rarely matters in practice (see Performance section below).

---

## Solution 3: Curried Function

A curried handler is defined once and returns a closure per invocation:

```jsx
class HeaderRows extends React.Component {
  handleSort = (column) => (event) => {
    console.log(column); // captured in closure
  };

  render() {
    return (
      <tr>
        {this.props.defaultColumns.map((column) => (
          <th onClick={this.handleSort(column)} key={column}>
            {column}
          </th>
        ))}
      </tr>
    );
  }
}
```

`this.handleSort(column)` is called during render and **returns a function** — that returned function is what React receives as `onClick`.

---

## Solution 4: Modern Functional Component + Hooks (Best Practice Today)

### Basic — Inline Arrow (Most Common)

```jsx
function HeaderRows({ defaultColumns, externalColumns, onSort }) {
  return (
    <tr>
      {defaultColumns.map((column) => (
        <th key={column} onClick={() => onSort(column)}>
          {column}
        </th>
      ))}
      {externalColumns.map(([columnName]) => (
        <th key={columnName}>{columnName}</th>
      ))}
    </tr>
  );
}
```

### With `useCallback` (when child is memoized)

```jsx
import { useCallback } from 'react';

function HeaderRows({ defaultColumns, onSort }) {
  const handleColumnClick = useCallback(
    (column) => () => onSort(column),
    [onSort]
  );

  return (
    <tr>
      {defaultColumns.map((column) => (
        <th key={column} onClick={handleColumnClick(column)}>
          {column}
        </th>
      ))}
    </tr>
  );
}

export default React.memo(HeaderRows);
```

### `data-*` Attribute + Single Handler (for large flat lists)

```jsx
function HeaderRows({ defaultColumns, onSort }) {
  function handleSort(event) {
    const column = event.currentTarget.dataset.column;
    onSort(column);
  }

  return (
    <tr>
      {defaultColumns.map((column) => (
        <th key={column} data-column={column} onClick={handleSort}>
          {column}
        </th>
      ))}
    </tr>
  );
}
```

One handler, no closures per item. Caveat: `data-*` values are always strings, so only use this for primitives.

---

## Performance Considerations

Inline arrow functions and `.bind()` create a **new function object on every render**. This only becomes a real problem when:

- A child uses `React.memo` (or `shouldComponentUpdate`), AND
- That re-render is actually expensive

**The community consensus:** don't memoize by default. Profile first, optimize where it shows. A `<th>` re-rendering is not expensive.

| Situation | Recommended Approach |
|---|---|
| Simple list, no memoization | Inline arrow function |
| Memoized child receiving the handler | `useCallback` in the parent |
| Very large flat list, values are strings | `data-*` + single handler |
| Complex values (objects, arrays) | Curried `useCallback` or inline arrow |

**Also note:** the original code is missing `key` props on mapped elements — always add a stable, unique `key` when rendering lists.
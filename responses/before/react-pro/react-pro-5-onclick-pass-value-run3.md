<!-- before / react-pro / react-pro-5-onclick-pass-value / run 3 -->

**Duration**: 83.5s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 83.45s > 60s

---
Here is the answer from the `react-pro` agent:

---

# React onClick: How to Pass a Value to an Event Handler

## Why Your Current Code Does Not Work

The root cause is a mismatch between what you *think* you are passing and what React actually passes to the handler.

When you write:

```jsx
<th value={column} onClick={that.handleSort}>{column}</th>
```

You are passing the function *reference* `that.handleSort` directly as the handler. React will call it as:

```js
handleSort(syntheticEvent)
```

The first (and only) argument React provides is the **SyntheticEvent object** — not the `value` prop you set on the element. The `value` prop on a `<th>` is not a standard HTML attribute and React does not forward it to your handler automatically. That is why you see the `SyntheticMouseEvent` object logged instead of the column string.

---

## Approach 1: Inline Arrow Function in JSX

The most straightforward fix. The arrow function captures `column` from its closure and calls your handler with it explicitly.

```jsx
var HeaderRows = React.createClass({
  handleSort: function(value) {
    console.log(value); // logs the column string
  },
  render: function () {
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
});
```

**How it works:** `() => this.handleSort(column)` is a new function created on each render. When clicked, it invokes `handleSort` with the `column` value already baked in.

**Drawback:** A new function is allocated on every render for every `<th>`. For small lists this is negligible; for large lists see the performance section below.

---

## Approach 2: Using `.bind()`

`.bind()` lets you pre-fill the first argument of a function, creating a new function with that value bound.

```jsx
var HeaderRows = React.createClass({
  handleSort: function(value, event) {
    // Note the argument order: bound value comes first, event second
    console.log(value); // logs the column string
    console.log(event); // logs the SyntheticEvent if you need it
  },
  render: function () {
    return (
      <tr>
        {this.props.defaultColumns.map((column) => (
          <th key={column} onClick={this.handleSort.bind(this, column)}>
            {column}
          </th>
        ))}
      </tr>
    );
  }
});
```

**Important detail about argument order with `.bind()`:** Any arguments passed to `.bind()` after the context (`this`) are prepended to the argument list. React's SyntheticEvent is appended as the *last* argument automatically, so your handler signature becomes `(column, event)`.

---

## Approach 3: Handler Factory / Currying

A handler factory is a function that *returns* a function. You call it once per column and get back a specific click handler for that column.

```jsx
var HeaderRows = React.createClass({
  handleSort: function(value) {
    return (event) => {
      console.log(value); // logs the column string
    };
  },
  render: function () {
    return (
      <tr>
        {this.props.defaultColumns.map((column) => (
          <th key={column} onClick={this.handleSort(column)}>
            {column}
          </th>
        ))}
      </tr>
    );
  }
});
```

---

## Approach 4: `data-*` Attributes — Zero Extra Functions

This approach avoids creating any extra functions. You store the value in a standard HTML `data-*` attribute and read it back from the event inside a single shared handler.

```jsx
var HeaderRows = React.createClass({
  handleSort: function(event) {
    var value = event.currentTarget.dataset.column;
    console.log(value); // logs the column string
  },
  render: function () {
    return (
      <tr>
        {this.props.defaultColumns.map((column) => (
          <th
            key={column}
            data-column={column}
            onClick={this.handleSort}
          >
            {column}
          </th>
        ))}
      </tr>
    );
  }
});
```

**Why `currentTarget` instead of `target`?** `event.currentTarget` is always the element the handler is *attached to* (the `<th>`), while `event.target` could be a child node. Using `currentTarget` is more reliable.

**Limitation:** `data-*` attributes are always strings, so complex objects need serialization.

---

## Approach 5: Modern Functional Component with Hooks

```jsx
import React, { useCallback } from 'react';

function HeaderRows({ defaultColumns, externalColumns, onSort }) {
  const handleSort = useCallback((column) => {
    console.log(column);
    onSort?.(column);
  }, []);

  return (
    <tr>
      {defaultColumns.map((column) => (
        <th key={column} onClick={() => handleSort(column)}>
          {column}
        </th>
      ))}
      {externalColumns.map(([externalColumnName]) => (
        <th key={externalColumnName}>{externalColumnName}</th>
      ))}
    </tr>
  );
}
```

---

## Approach 6: Memoized Child + `useCallback` (Performance-Optimized)

For large, frequently re-rendering lists, extract each column into its own memoized child:

```jsx
import React, { useCallback, memo } from 'react';

const SortableHeader = memo(function SortableHeader({ column, onSort }) {
  const handleClick = useCallback(() => {
    onSort(column);
  }, [column, onSort]);

  return <th onClick={handleClick}>{column}</th>;
});

function HeaderRows({ defaultColumns, externalColumns }) {
  const handleSort = useCallback((column) => {
    console.log(column);
  }, []);

  return (
    <tr>
      {defaultColumns.map((column) => (
        <SortableHeader key={column} column={column} onSort={handleSort} />
      ))}
      {externalColumns.map(([name]) => (
        <th key={name}>{name}</th>
      ))}
    </tr>
  );
}
```

---

## Performance Considerations

| Approach | New function per render? | Best for |
|---|---|---|
| Inline arrow `() => fn(val)` | Yes, one per item | Small lists, simplicity |
| `.bind(this, val)` | Yes, one per item | Class components |
| Handler factory / currying | Yes, one per item | Class components, readable intent |
| `data-*` attribute | No — single shared handler | Large lists, string values only |
| Memoized child + `useCallback` | No — stable references | Large lists, complex values |

> For most real-world lists (under a few hundred items), the overhead of inline arrow functions or `.bind()` in JSX is completely negligible. Do not prematurely optimize — only reach for `memo` + `useCallback` when you have profiled and confirmed re-renders are a bottleneck.

---

## Quick Reference

```jsx
// 1. Inline arrow (simplest)
<th onClick={() => this.handleSort(column)}>

// 2. bind
<th onClick={this.handleSort.bind(this, column)}>

// 3. Factory / currying
handleSort = (value) => (event) => { ... }
<th onClick={this.handleSort(column)}>

// 4. data-* attribute (no extra functions)
<th data-column={column} onClick={this.handleSort}>
// inside handler: event.currentTarget.dataset.column

// 5. Functional + useCallback (modern best practice)
const handleSort = useCallback((column) => { ... }, []);
<th onClick={() => handleSort(column)}>
```
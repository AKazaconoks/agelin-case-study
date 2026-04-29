<!-- before / python-pro / python-pro-1-decorator-chain / run 1 -->

**Duration**: 37.1s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here's the complete answer from the Python expert:

---

# Python Decorators: A Complete Guide

## 1. How Decorators Work Conceptually

A decorator is syntactic sugar for **higher-order functions** — functions that accept a function as an argument and return a new function. The `@decorator` syntax is equivalent to:

```python
def say():
    return "Hello"

say = make_bold(say)
```

When you stack decorators, Python applies them **bottom-up** (innermost first), but the resulting call chain executes **top-down**:

```
@make_bold       →  applied second (outermost wrapper)
@make_italic     →  applied first  (innermost wrapper)
def say(): ...
```

This is identical to writing `say = make_bold(make_italic(say))`.

---

## 2. Implementing `make_bold` and `make_italic`

```python
import functools


def make_bold(func):
    @functools.wraps(func)  # Preserves func's metadata (name, docstring, etc.)
    def wrapper(*args, **kwargs):
        return f"<b>{func(*args, **kwargs)}</b>"
    return wrapper


def make_italic(func):
    @functools.wraps(func)
    def wrapper(*args, **kwargs):
        return f"<i>{func(*args, **kwargs)}</i>"
    return wrapper


@make_bold
@make_italic
def say():
    """Returns a greeting."""
    return "Hello"


print(say())           # <b><i>Hello</i></b>
print(say.__name__)    # say  (not "wrapper", thanks to functools.wraps)
print(say.__doc__)     # Returns a greeting.
```

---

## 3. How Decorator Chaining Works (Step-by-Step)

```python
# Step 1 — define the raw function
def say():
    return "Hello"

# Step 2 — apply @make_italic  (innermost decorator first)
say = make_italic(say)
# say() now returns "<i>Hello</i>"

# Step 3 — apply @make_bold    (outermost decorator second)
say = make_bold(say)
# say() now returns "<b><i>Hello</i></b>"

# Final call chain when say() is invoked:
#   make_bold.wrapper()
#     └─ calls make_italic.wrapper()
#           └─ calls original say()  →  "Hello"
#         returns "<i>Hello</i>"
#     returns "<b><i>Hello</i></b>"
```

---

## 4. Best Practices: Why `functools.wraps` Matters

Without `@functools.wraps`, the decorator silently replaces the wrapped function's identity:

```python
def naive_bold(func):
    def wrapper(*args, **kwargs):          # No @functools.wraps
        return f"<b>{func(*args, **kwargs)}</b>"
    return wrapper

@naive_bold
def say():
    """Returns a greeting."""
    return "Hello"

print(say.__name__)   # wrapper   ← WRONG: debugging is now harder
print(say.__doc__)    # None      ← WRONG: docstring is lost
```

`@functools.wraps(func)` copies `__name__`, `__qualname__`, `__doc__`, `__dict__`, `__module__`, and `__wrapped__` from the original onto the wrapper. **Always use it.**

---

## 5. A General, Reusable `html_tag` Decorator Factory

Instead of a new decorator per tag, use a **decorator factory** — a function that takes arguments and *returns* a decorator:

```python
import functools


def html_tag(tag: str):
    """Wraps a function's return value in an HTML tag."""
    def decorator(func):
        @functools.wraps(func)
        def wrapper(*args, **kwargs):
            return f"<{tag}>{func(*args, **kwargs)}</{tag}>"
        return wrapper
    return decorator


@html_tag("b")
@html_tag("i")
def say():
    return "Hello"

print(say())   # <b><i>Hello</i></b>


@html_tag("h1")
@html_tag("b")
def title():
    return "Welcome"

print(title())  # <h1><b>Welcome</b></h1>
```

The extra nesting layer (`factory → decorator → wrapper`) is the standard Python pattern for **parameterized decorators**.

---

## Summary

| Concept | Key Point |
|---|---|
| `@decorator` syntax | Sugar for `func = decorator(func)` |
| Stacking order | Bottom decorator applied first (innermost) |
| Call order | Top decorator executes first (outermost) |
| `functools.wraps` | Always use it — preserves function metadata |
| Decorator factory | Add a parameter layer when the decorator needs arguments |
| `*args, **kwargs` | Always forward them so the wrapper works with any signature |
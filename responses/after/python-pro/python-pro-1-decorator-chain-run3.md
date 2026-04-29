<!-- after / python-pro / python-pro-1-decorator-chain / run 3 -->

**Duration**: 43.1s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here's the complete answer from the python-pro agent:

---

## Making and Chaining Decorators in Python

### The Direct Solution

```python
import functools

def make_bold(fn):
    @functools.wraps(fn)
    def wrapper(*args, **kwargs):
        return f"<b>{fn(*args, **kwargs)}</b>"
    return wrapper

def make_italic(fn):
    @functools.wraps(fn)
    def wrapper(*args, **kwargs):
        return f"<i>{fn(*args, **kwargs)}</i>"
    return wrapper

@make_bold
@make_italic
def say():
    return "Hello"

say()  # → "<b><i>Hello</i></b>"
```

---

### How Chaining Works

Python applies stacked decorators **bottom-up**. The code above is exactly equivalent to:

```python
say = make_italic(say)   # applied first  → "<i>Hello</i>"
say = make_bold(say)     # applied second → "<b><i>Hello</i></b>"
```

Read the decorator list from the function outward — the one closest to `def` wraps first.

---

### Generalized Pattern — a Tag Factory

Instead of a separate decorator per tag, use a **decorator factory**:

```python
def html_tag(tag):
    def decorator(fn):
        @functools.wraps(fn)
        def wrapper(*args, **kwargs):
            return f"<{tag}>{fn(*args, **kwargs)}</{tag}>"
        return wrapper
    return decorator

@html_tag("b")
@html_tag("i")
def say():
    return "Hello"

say()  # → "<b><i>Hello</i></b>"
```

---

### Best Practices

| Practice | Why |
|---|---|
| `@functools.wraps(fn)` | Preserves `__name__`, `__doc__`, `__wrapped__` for introspection |
| `*args, **kwargs` in wrapper | Makes the decorator work with any function signature |
| Return `wrapper`, not `wrapper()` | A common beginner mistake — calling it at decoration time replaces the function with its return value |
| One responsibility per decorator | Keeps them composable and single-purpose |

The `__wrapped__` attribute set by `functools.wraps` also lets you access the original unwrapped function via `inspect.unwrap(say)` — useful for testing logic in isolation.
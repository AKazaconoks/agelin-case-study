<!-- after / python-pro / python-pro-1-decorator-chain / run 2 -->

**Duration**: 39.4s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
## How to Make and Chain Decorators in Python

### 1. How decorators work conceptually

A decorator is syntactic sugar for passing a function to another function and rebinding the name. This:

```python
@make_bold
def say():
    return "Hello"
```

is exactly equivalent to:

```python
def say():
    return "Hello"
say = make_bold(say)
```

---

### 2. Implementation

```python
from __future__ import annotations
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
    """Return a greeting."""
    return "Hello"

print(say())         # <b><i>Hello</i></b>
print(say.__name__)  # say  (preserved by functools.wraps)
```

---

### 3. How chaining / ordering works

Multiple decorators are applied **bottom-up** but execute **outside-in**:

```python
@make_bold       # applied second → outermost wrapper
@make_italic     # applied first  → innermost wrapper
def say():
    return "Hello"
```

Python expands this as:

```python
say = make_bold(make_italic(say))
```

Call stack when `say()` runs:

```
make_bold.wrapper        → adds <b>...</b>
  make_italic.wrapper    → adds <i>...</i>
    original say()       → returns "Hello"
  ← "Hello" → "<i>Hello</i>"
← "<i>Hello</i>" → "<b><i>Hello</i></b>"
```

> Swap the decorator order and you get `<i><b>Hello</b></i>` — **order matters**.

---

### 4. Why `functools.wraps` matters

Without `@functools.wraps(fn)`, the wrapper clobbers the original function's metadata:

```python
# Without wraps:
say.__name__  # "wrapper"  — wrong
say.__doc__   # None       — lost

# With wraps:
say.__name__  # "say"      — correct
say.__doc__   # "Return a greeting."
```

`functools.wraps` copies `__name__`, `__doc__`, `__module__`, `__qualname__`, `__annotations__`, and sets `__wrapped__` so debuggers and `help()` see through to the real function. Always use it.

---

### Bonus: Tag factory pattern

If you need many HTML tags, avoid repeating yourself with a factory:

```python
def make_tag(tag):
    def decorator(fn):
        @functools.wraps(fn)
        def wrapper(*args, **kwargs):
            return f"<{tag}>{fn(*args, **kwargs)}</{tag}>"
        return wrapper
    return decorator

make_bold   = make_tag("b")
make_italic = make_tag("i")
```
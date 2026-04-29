<!-- after / python-pro / python-pro-1-decorator-chain / run 1 -->

**Duration**: 36.8s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here's the full answer from the `python-pro` agent:

---

## How Python Decorators Work (and How to Chain Them)

### The Implementation

```python
from __future__ import annotations
import functools
from collections.abc import Callable


def make_bold(fn: Callable[..., str]) -> Callable[..., str]:
    @functools.wraps(fn)
    def wrapper(*args: object, **kwargs: object) -> str:
        return f"<b>{fn(*args, **kwargs)}</b>"
    return wrapper


def make_italic(fn: Callable[..., str]) -> Callable[..., str]:
    @functools.wraps(fn)
    def wrapper(*args: object, **kwargs: object) -> str:
        return f"<i>{fn(*args, **kwargs)}</i>"
    return wrapper


@make_bold
@make_italic
def say() -> str:
    return "Hello"

say()  # → "<b><i>Hello</i></b>"
```

---

### How Decorators Work

A decorator is a callable that takes a function and returns a replacement function. The `@` syntax is pure sugar:

```python
@make_bold
def say(): ...
# is exactly equivalent to:
say = make_bold(say)
```

---

### How Chaining Works (Order Matters)

Decorators are applied **bottom-up** at definition time:

```python
@make_bold        # applied second → outermost layer
@make_italic      # applied first  → innermost layer
def say(): ...
# expands to: say = make_bold(make_italic(say))
```

Call trace at runtime:
```
say()
  → make_bold's wrapper()       → "<b>" + ...
      → make_italic's wrapper() → "<i>" + ...
          → original say()      → "Hello"
        ← "<i>Hello</i>"
    ← "<b><i>Hello</i></b>"
```

---

### Why `functools.wraps` Matters

Without it, the wrapper silently clobbers `__name__`, `__doc__`, and `__module__`:

```python
# Without functools.wraps:
say.__name__  # "wrapper"  ← wrong
say.__doc__   # None       ← lost

# With @functools.wraps(fn):
say.__name__  # "say"      ← correct
say.__doc__   # preserved
```

This affects stack traces, `help()`, logging, and introspection — **always use `@functools.wraps(fn)` inside every decorator**.

---

### Runnable Tests

```python
# test_decorators.py
import pytest
from decorators import make_bold, make_italic, say

def test_say_chained():
    assert say() == "<b><i>Hello</i></b>"

def test_make_bold_alone():
    @make_bold
    def greet(): return "Hi"
    assert greet() == "<b>Hi</b>"

def test_make_italic_alone():
    @make_italic
    def greet(): return "Hi"
    assert greet() == "<i>Hi</i>"

@pytest.mark.parametrize("text,expected", [
    ("Hello", "<b><i>Hello</i></b>"),
    ("",      "<b><i></i></b>"),
])
def test_chaining_parametrized(text, expected):
    @make_bold
    @make_italic
    def msg(): return text
    assert msg() == expected

def test_functools_wraps_preserves_metadata():
    @make_bold
    @make_italic
    def documented():
        """My docstring."""
        return "x"
    assert documented.__name__ == "documented"
    assert documented.__doc__ == "My docstring."
```

Run with: `pytest -x test_decorators.py -v`

---

> **Note:** If you need decorators that accept their own arguments (e.g., `@wrap_tag("b")`), the pattern requires one more nesting level — just ask.
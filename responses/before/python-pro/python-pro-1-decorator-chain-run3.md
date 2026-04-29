<!-- before / python-pro / python-pro-1-decorator-chain / run 3 -->

**Duration**: 54.5s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here's the full answer from the `python-pro` agent:

---

## How Decorators Work in Python

A decorator is a callable that takes a function as input and returns a new callable. The `@` syntax is pure syntactic sugar:

```python
@make_bold
def say():
    return "Hello"

# is exactly equivalent to:
def say():
    return "Hello"
say = make_bold(say)
```

---

## 1. Core Concept: The Wrapper Pattern

Every decorator follows the same structural skeleton:

```python
import functools

def decorator(func):
    @functools.wraps(func)  # preserves __name__, __doc__, __annotations__, etc.
    def wrapper(*args, **kwargs):
        result = func(*args, **kwargs)
        return result  # transform result here

    return wrapper
```

`functools.wraps` is not optional boilerplate — without it, `say.__name__` becomes `"wrapper"`, `say.__doc__` is lost, and introspection tools (debuggers, Sphinx, `help()`, `pytest`) all see the wrong function.

---

## 2. Implementing `make_bold` and `make_italic`

```python
import functools

def make_bold(func):
    @functools.wraps(func)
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
    """Return a friendly greeting."""
    return "Hello"

print(say())          # <b><i>Hello</i></b>
print(say.__name__)   # say  (not "wrapper" — thanks to functools.wraps)
```

---

## 3. Why the Output Is `<b><i>Hello</i></b>` and Not `<i><b>Hello</b></i>`

Decorators are applied **bottom-up** but execute **outside-in**. Walk through the desugaring:

```python
# Step 1 — innermost decorator applied first:
say = make_italic(say)       # say is now italic_wrapper(original_say)

# Step 2 — outermost decorator applied second:
say = make_bold(say)         # say is now bold_wrapper(italic_wrapper(original_say))
```

When you call `say()` the call chain is:

```
bold_wrapper()
  └─► italic_wrapper()
        └─► original say()  →  "Hello"
      returns "<i>Hello</i>"
  returns "<b><i>Hello</i></b>"
```

`make_italic` is *closer* to the original function, so it wraps first. `make_bold` wraps the already-italicised string. Reading the decorator stack **top-to-bottom** tells you the outer HTML order.

---

## 4. Bonus: A Generalised Parameterised Decorator Factory

Instead of one decorator per tag, use a **decorator factory**:

```python
import functools

def html_tag(tag):
    """Decorator factory that wraps a function's return value in an HTML tag."""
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
@html_tag("em")
@html_tag("span")
def title():
    return "Python"

print(title())  # <h1><em><span>Python</span></em></h1>
```

The three-level nesting (`factory → decorator → wrapper`) is the standard Python pattern for parameterised decorators.

---

## Summary

| Concept | Key Point |
|---|---|
| `@decorator` syntax | Syntactic sugar for `func = decorator(func)` |
| Application order | Bottom-up: innermost `@` applied first |
| Execution order | Outside-in: outermost wrapper runs first |
| `functools.wraps` | Preserves `__name__`, `__doc__`, `__wrapped__` — always use it |
| Parameterised decorators | Add an outer factory function: `html_tag(tag)` → `decorator(func)` → `wrapper(*args)` |
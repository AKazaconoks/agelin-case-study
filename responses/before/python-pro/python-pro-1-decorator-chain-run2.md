<!-- before / python-pro / python-pro-1-decorator-chain / run 2 -->

**Duration**: 66.6s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 66.56s > 60s

---
Here's the expert answer from the `python-pro` agent:

---

## Python Decorators: A Complete Guide

### 1. The Specific Solution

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
    return "Hello"


print(say())  # <b><i>Hello</i></b>
```

---

### 2. How Decorator Chaining Works

The `@` syntax is pure syntactic sugar. This:

```python
@make_bold
@make_italic
def say():
    return "Hello"
```

is exactly equivalent to:

```python
def say():
    return "Hello"

say = make_italic(say)   # applied first (innermost)
say = make_bold(say)     # applied second (outermost)
```

**Execution order follows a two-phase model:**

| Phase | Order | What happens |
|---|---|---|
| Decoration (definition time) | Bottom-up | `make_italic` wraps `say`, then `make_bold` wraps the result |
| Call time | Outside-in | `make_bold`'s wrapper runs first, calls `make_italic`'s wrapper, which calls the original `say` |

A concrete trace for `say()`:

```
make_bold.wrapper()        # entered first
  └─ make_italic.wrapper() # entered second
       └─ say()            # "Hello"
     returns "<i>Hello</i>"
  returns "<b><i>Hello</i></b>"
```

---

### 3. The General Pattern: Writing Decorators Correctly

A robust decorator always follows this template:

```python
import functools

def my_decorator(func):
    @functools.wraps(func)          # preserve metadata
    def wrapper(*args, **kwargs):
        # --- before ---
        result = func(*args, **kwargs)  # call the original
        # --- after ---
        return result
    return wrapper
```

**Why `functools.wraps` matters** — without it:

```python
# Without @functools.wraps:
print(say.__name__)   # "wrapper"  -- breaks introspection
print(say.__doc__)    # None       -- docstring is lost

# With @functools.wraps:
print(say.__name__)   # "say"      ✓
```

It also sets `wrapper.__wrapped__ = func`, allowing `inspect.unwrap()` to pierce through layers.

---

### 4. Advanced Pattern: Decorator Factory (Parameterised Decorators)

When you need to pass arguments to a decorator (`@retry(times=5)`), add one extra nesting level:

```python
import functools, time, logging

def retry(times=3, delay=0.5, exceptions=(Exception,)):
    def decorator(func):
        @functools.wraps(func)
        def wrapper(*args, **kwargs):
            last_exc = None
            for attempt in range(1, times + 1):
                try:
                    return func(*args, **kwargs)
                except exceptions as exc:
                    last_exc = exc
                    if attempt < times:
                        time.sleep(delay)
            raise RuntimeError(f"{func.__qualname__!r} failed after {times} attempts") from last_exc
        return wrapper
    return decorator

@retry(times=3, delay=0.1, exceptions=(ValueError,))
def parse_value(raw: str) -> int:
    return int(raw)
```

The three levels: `retry(times=3)` → returns `decorator` → applied to `parse_value` → returns `wrapper`.

---

### 5. Common Pitfalls

| Pitfall | Problem | Fix |
|---|---|---|
| Forgetting `functools.wraps` | Destroys `__name__`, `__doc__` | Always include it |
| Not returning result | `return func(...)` missing | Always `return func(*args, **kwargs)` |
| Calling factory without `()` | `@retry` instead of `@retry()` | Factory needs to be called |
| Shared mutable state | State leaks across calls | Initialise state inside `wrapper`, not outside |

---

### Quick-Reference Cheat Sheet

```python
# Plain decorator
def decorator(func):
    @functools.wraps(func)
    def wrapper(*args, **kwargs):
        return func(*args, **kwargs)
    return wrapper

# Parameterised decorator (factory)
def decorator_factory(param):
    def decorator(func):
        @functools.wraps(func)
        def wrapper(*args, **kwargs):
            return func(*args, **kwargs)
        return wrapper
    return decorator

# Class-based decorator (when persistent state is needed)
class Decorator:
    def __init__(self, func):
        functools.update_wrapper(self, func)
        self.func = func
    def __call__(self, *args, **kwargs):
        return self.func(*args, **kwargs)
```

**Key takeaway:** Decorators are applied bottom-up at definition time, but execute outside-in at call time. Always use `functools.wraps` and always `return func(*args, **kwargs)`.
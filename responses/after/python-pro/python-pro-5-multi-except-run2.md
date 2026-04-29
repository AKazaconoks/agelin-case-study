<!-- after / python-pro / python-pro-5-multi-except / run 2 -->

**Duration**: 25.9s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
## Catching multiple exceptions in one line (Python 3)

Wrap the exception types in a **tuple**:

```python
try:
    # something that may fail
except (IDontLikeYouException, YouAreBeingMeanException):
    # say please
```

The parentheses are **required** — a bare comma-separated list collides with the old Python 2 binding syntax.

---

### Binding the exception to a variable at the same time

Use `as` after the tuple:

```python
try:
    result = do_something()
except (ValueError, TypeError) as e:
    print(f"Caught: {type(e).__name__}: {e}")
```

`e` is scoped to the `except` block and deleted after it exits (Python 3 behaviour to avoid reference cycles).

---

### Historical note: Python 2

In Python 2, the comma syntax `except Exception, e:` meant *catch `Exception` and bind it to `e`*. That is why a bare comma list of types is ambiguous. Python 2 also supported the parenthesised tuple form, so the tuple syntax works in both versions:

```python
# Works in both Python 2 and Python 3
except (ValueError, TypeError) as e:
    ...
```

---

### Practical example

```python
def read_file(path: str) -> str:
    try:
        with open(path) as fh:
            return fh.read()
    except (FileNotFoundError, PermissionError) as e:
        raise RuntimeError(f"Cannot read {path!r}: {e}") from e
```

**Key points:**
- The tuple can hold any number of exception types.
- Exception classes are matched by `isinstance`, so a base class like `OSError` catches all its subclasses — use the most specific types your handler can meaningfully deal with.
- Avoid bare `except:` (no type at all); it silently swallows `KeyboardInterrupt` and `SystemExit`.
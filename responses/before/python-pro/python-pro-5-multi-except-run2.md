<!-- before / python-pro / python-pro-5-multi-except / run 2 -->

**Duration**: 30.4s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
## Catching Multiple Exceptions in One `except` Clause

### The Correct Syntax: A Tuple of Exception Types

Pass the exception types as a **tuple** inside the `except` clause:

```python
try:
    # do something that may fail
except (IDontLikeYouException, YouAreBeingMeanException):
    print("please")
```

The parentheses are **required** — they form a tuple. Without them you get a `SyntaxError` in Python 3 (and the old misleading "bind to variable" behavior in Python 2).

---

### Capturing the Exception Object

Add `as e` after the tuple. Note: Python 3 scopes `e` to the `except` block and deletes it afterward.

```python
try:
    result = 1 / 0
except (ValueError, ZeroDivisionError) as e:
    print(f"Caught {type(e).__name__}: {e}")
    # Caught ZeroDivisionError: division by zero
```

---

### When to Use a Common Base Class Instead

If the exceptions share a meaningful relationship, catching the base class is cleaner:

```python
# Standard library example — FileNotFoundError, PermissionError, etc. all inherit from OSError
try:
    with open("/etc/shadow") as f:
        data = f.read()
except OSError as e:
    print(f"OS-level failure: {e}")
```

**Guideline:** prefer the base-class approach when the exceptions are semantically related and you own (or the stdlib defines) the hierarchy. Use the tuple approach for unrelated exception types from third-party code, or when catching a base class would be too broad.

---

### Quick Reference

| Goal | Syntax |
|---|---|
| Catch multiple types, no object needed | `except (ExcA, ExcB):` |
| Catch multiple types, inspect the object | `except (ExcA, ExcB) as e:` |
| Catch a whole family of related errors | `except CommonBase as e:` |
| Re-raise the original exception unchanged | `raise` (bare, inside the block) |
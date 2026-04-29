<!-- before / python-pro / python-pro-5-multi-except / run 1 -->

**Duration**: 27.9s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Yes, Python provides a clean syntax for this. You group the exception types in a **tuple** inside the `except` clause.

## 1. Basic Syntax: Tuple of Exceptions

```python
try:
    # do something that may fail
except (IDontLikeYouException, YouAreBeingMeanException):
    # say please
```

The parentheses are mandatory. Without them, the old Python 2 syntax `except ExceptionType, variable_name` is parsed instead, which is both wrong and a `SyntaxError` in Python 3.

## 2. Capturing the Exception Instance

Use `as` to bind the caught exception to a name:

```python
try:
    # do something that may fail
except (IDontLikeYouException, YouAreBeingMeanException) as e:
    print(f"Caught: {type(e).__name__}: {e}")
    # say please
```

The `as e` binding is scoped to the `except` block. Python explicitly deletes `e` after the block exits to avoid reference cycles with tracebacks.

## 3. Exception Hierarchy and Best Practices

**Catch the most specific exception you can.** The bare `except:` (no type at all) catches everything including `SystemExit`, `KeyboardInterrupt`, and `GeneratorExit`, which are almost never what you want. Prefer `except Exception:` at minimum if you need a catch-all, since `Exception` does not include those system-level exceptions.

```
BaseException
 ├── SystemExit
 ├── KeyboardInterrupt
 ├── GeneratorExit
 └── Exception          # catch-all for "normal" errors
      ├── ValueError
      ├── TypeError
      ├── OSError
      │    ├── FileNotFoundError
      │    └── PermissionError
      └── ...
```

If two exceptions share a common base class that is specific enough, catching the base class is cleaner than listing both:

```python
# Instead of:
except (FileNotFoundError, PermissionError) as e: ...

# You can catch their common parent:
except OSError as e: ...
```

Only do this when the parent class doesn't encompass unrelated exceptions you don't want to handle.

**Summary:**

| Goal | Syntax |
|---|---|
| Catch one exception | `except ValueError:` |
| Catch multiple exceptions, same handler | `except (ValueError, TypeError):` |
| Catch multiple, bind instance | `except (ValueError, TypeError) as e:` |
| Catch all normal errors | `except Exception as e:` |
| Catch truly everything (rare) | `except BaseException as e:` |
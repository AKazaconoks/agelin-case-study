<!-- after / python-pro / python-pro-5-multi-except / run 3 -->

**Duration**: 27.8s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here's the answer from the python-pro agent:

---

**Correct modern syntax** — wrap the exception types in a **tuple**:

```python
try:
    pass  # operation that may raise
except (IDontLikeYouException, YouAreBeingMeanException):
    print("please")
```

The parentheses are **required** — they form a tuple.

---

**Accessing the exception object**

Use `as e` after the tuple:

```python
try:
    result = some_api_call()
except (ConnectionError, TimeoutError) as e:
    print(f"Network problem: {type(e).__name__}: {e}")
    raise  # re-raise if you can't recover
```

Note: `e` is scoped to the `except` block only and is deleted from the local namespace when the block exits (Python 3 behavior).

---

**Full runnable example**

```python
class IDontLikeYouException(Exception):
    pass

class YouAreBeingMeanException(Exception):
    pass

def handle(exc_class: type) -> None:
    try:
        raise exc_class("test message")
    except (IDontLikeYouException, YouAreBeingMeanException) as e:
        print(f"Caught {type(e).__name__}: {e} — say please")

handle(IDontLikeYouException)
handle(YouAreBeingMeanException)
```

Output:
```
Caught IDontLikeYouException: test message — say please
Caught YouAreBeingMeanException: test message — say please
```

---

**Why the comma syntax didn't work**

`except IDontLikeYouException, YouAreBeingMeanException:` is Python 2 syntax for binding the exception to a variable name (`except ExcType, variable_name:`). In Python 3 this was replaced with `except ExcType as variable_name:`, and catching multiple types requires the tuple form.

---

**Best practices**

- **Never use bare `except:`** — it silently swallows `KeyboardInterrupt`, `SystemExit`, etc. Use `except Exception:` at the broadest.
- **List specific exceptions before general ones** if you have multiple handlers:
  ```python
  except (FileNotFoundError, PermissionError) as e:
      ...  # handle known OS errors
  except OSError as e:
      ...  # fallback for any other OS error
  ```
- **Prefer re-raising** (`raise`) over swallowing if you can't meaningfully recover — it preserves the original traceback.
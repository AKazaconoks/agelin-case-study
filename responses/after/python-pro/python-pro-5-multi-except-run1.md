<!-- after / python-pro / python-pro-5-multi-except / run 1 -->

**Duration**: 26.3s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the answer from the python-pro agent:

---

**Use a parenthesized tuple of exception types in a single `except` clause.**

**1. Basic tuple syntax (Python 3)**

```python
try:
    raise IDontLikeYouException("not today")
except (IDontLikeYouException, YouAreBeingMeanException):
    print("say please")
```

The parentheses are **required** — they form a tuple, not grouping syntax.

---

**2. Binding the exception to a variable**

```python
try:
    raise ValueError("bad input")
except (ValueError, TypeError) as e:
    print(f"Caught {type(e).__name__}: {e}")
```

`as e` works exactly the same as with a single exception type. Note: `e` is deleted from local scope after the `except` block exits (Python 3 scoping rule), so capture it explicitly if you need it later.

---

**3. Why the comma syntax breaks**

In Python 2, `except ValueError, e:` was the binding syntax — the comma bound the exception to `e`. It did **not** catch multiple types. In Python 3 that syntax is a `SyntaxError`. The tuple form `(ValueError, TypeError)` is unambiguous and is the correct approach in both Python 2.6+ and Python 3.

---

**4. Runnable self-contained example**

```python
class IDontLikeYouException(Exception):
    pass

class YouAreBeingMeanException(Exception):
    pass

for exc in (IDontLikeYouException("rude"), YouAreBeingMeanException("meaner"), ValueError("other")):
    try:
        raise exc
    except (IDontLikeYouException, YouAreBeingMeanException) as e:
        print(f"Handled politely: {type(e).__name__}")
    except ValueError as e:
        print(f"Different handler: {e}")
```

Output:
```
Handled politely: IDontLikeYouException
Handled politely: YouAreBeingMeanException
Different handler: other
```

---

**Design notes:**
- The tuple can contain as many exception types as needed; order within the tuple doesn't matter.
- If you need different behavior per exception type, use separate `except` clauses — the tuple form is only a win when the handler body is identical.
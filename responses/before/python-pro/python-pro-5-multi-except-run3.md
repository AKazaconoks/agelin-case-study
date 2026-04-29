<!-- before / python-pro / python-pro-5-multi-except / run 3 -->

**Duration**: 44.3s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
## Catching Multiple Exceptions in Python

### 1. The Correct Syntax: A Tuple of Exceptions

Wrap the exception types in a **tuple** inside the `except` clause:

```python
try:
    # do something that may fail
except (IDontLikeYouException, YouAreBeingMeanException):
    # say please
```

The parentheses are **mandatory**. This is the canonical, idiomatic form in Python 3.

---

### 2. Capturing the Exception Instance

Use `as` to bind the exception object to a name:

```python
try:
    # do something that may fail
except (IDontLikeYouException, YouAreBeingMeanException) as e:
    print(f"Caught: {type(e).__name__}: {e}")
    # say please
```

**Scoping note:** The variable `e` is deleted from local scope at the end of the `except` block (to prevent reference cycles with tracebacks). If you need it afterward, copy it:

```python
except (ValueError, ZeroDivisionError) as e:
    saved_exc = e   # survives the block
```

---

### 3. Runnable Example

```python
class IDontLikeYouException(Exception): ...
class YouAreBeingMeanException(Exception): ...
class SomethingElseException(Exception): ...

def interact(mood: str) -> None:
    if mood == "dislike": raise IDontLikeYouException("I just don't like you.")
    if mood == "mean":    raise YouAreBeingMeanException("You are being mean!")
    if mood == "other":   raise SomethingElseException("Something else happened.")

for mood in ("dislike", "mean", "other", "fine"):
    try:
        interact(mood)
    except (IDontLikeYouException, YouAreBeingMeanException) as e:
        print(f"[social] {type(e).__name__} — say please.")
    except SomethingElseException as e:
        print(f"[other] {e}")
    else:
        print(f"[ok] mood={mood!r}")
```

Output:

```
[social] IDontLikeYouException — say please.
[social] YouAreBeingMeanException — say please.
[other] Something else happened.
[ok] mood='fine'
```

---

### 4. Best Practices

**Use exception hierarchies to reduce repetition.** If you control the exceptions, give them a shared base class:

```python
class SocialException(Exception): ...
class IDontLikeYouException(SocialException): ...
class YouAreBeingMeanException(SocialException): ...

try:
    interact(mood)
except SocialException:
    print("say please")   # catches all subclasses automatically
```

**Never use bare `except:`.** It catches `KeyboardInterrupt`, `SystemExit`, and `GeneratorExit` — signals the interpreter uses to shut down. Always be explicit:

```python
# Bad — swallows Ctrl-C, SystemExit, etc.
except:
    pass

# Good — catches only application-level errors
except Exception as e:
    logger.exception("Unexpected error: %s", e)
    raise
```

**`except*` for concurrent exceptions (Python 3.11+).** When using `asyncio.TaskGroup`, multiple exceptions can be raised simultaneously. `except*` handles them as an `ExceptionGroup`:

```python
try:
    async with asyncio.TaskGroup() as tg:
        tg.create_task(failing_task())
except* ValueError as eg:
    for exc in eg.exceptions:
        print(f"ValueError: {exc}")
```

---

### Summary

| Goal | Syntax |
|---|---|
| Catch one of several types | `except (TypeError, ValueError):` |
| Catch and inspect the instance | `except (TypeError, ValueError) as e:` |
| Catch a whole family of exceptions | Catch their common base class |
| Avoid swallowing crashes | Never use bare `except:` |
| Concurrent exceptions (3.11+) | `except* SomeError as eg:` |
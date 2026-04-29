<!-- before / docker-expert / so-21553353-cmd-vs-entrypoint / run 1 -->

**Duration**: 46.1s
**Strict pass**: false
**Timed out**: false
**Failure reason**: assertion failed

---
Here's the comprehensive answer from the Docker expert:

---

## `CMD` vs `ENTRYPOINT` in Docker

### 1. Core Conceptual Difference

**CMD** provides **default** commands/arguments that are **completely overridden** by anything passed to `docker run`. Think: "run this if nothing else is specified."

**ENTRYPOINT** defines a **fixed** entry point that *cannot* be overridden by `docker run` arguments — those arguments become *parameters* to the entrypoint instead.

---

### 2. Behavior with `docker run` Arguments

**CMD gets replaced entirely:**
```dockerfile
FROM alpine
CMD ["echo", "hello world"]
```
```bash
docker run myimage              # Output: hello world
docker run myimage echo goodbye # Output: goodbye  (CMD fully replaced)
```

**ENTRYPOINT receives arguments:**
```dockerfile
FROM alpine
ENTRYPOINT ["echo"]
```
```bash
docker run myimage              # Output: (blank)
docker run myimage "hello"      # Output: hello  (arg passed TO entrypoint)
docker run myimage ls           # Output: ls      (echo just prints "ls")
```

---

### 3. How They Interact Together

When both are present, **CMD supplies default arguments to ENTRYPOINT**:

```dockerfile
FROM alpine
ENTRYPOINT ["echo"]
CMD ["default message"]
```
```bash
docker run myimage                  # Output: default message
docker run myimage "custom message" # Output: custom message  (CMD replaced)
```

---

### 4. Shell Form vs Exec Form

Both support two syntax forms:

```dockerfile
# Shell form — runs via /bin/sh -c, shell is PID 1 (bad for signals)
CMD echo "hello"

# Exec form — process is PID 1 (recommended for production)
CMD ["echo", "hello"]
```

**Always prefer exec form** (`["executable", "arg1"]`) so your process receives signals like `SIGTERM` properly instead of the shell swallowing them.

---

### 5. When to Use Each

**Use CMD** for flexible, general-purpose images where users may want to run different things:
```dockerfile
FROM python:3.9
COPY . /app
WORKDIR /app
CMD ["python", "app.py"]   # easily overridden at runtime
```

**Use ENTRYPOINT** for single-purpose "executable" containers (CLI tools, etc.):
```dockerfile
FROM alpine
RUN apk add --no-cache curl
ENTRYPOINT ["curl"]
CMD ["--help"]             # sensible default if no URL given
```
Usage: `docker run mycurl https://api.example.com`

**Use both** when the container always does one thing, but with configurable parameters:
```dockerfile
ENTRYPOINT ["./entrypoint.sh"]   # always runs init + main logic
CMD ["python", "app.py"]         # default mode, overridable
```

---

### 6. Summary

| | CMD | ENTRYPOINT |
|---|---|---|
| **Purpose** | Default command/args | Fixed entry point |
| **`docker run` args** | Completely replace CMD | Become parameters to ENTRYPOINT |
| **Best for** | Flexible base images | Single-purpose/executable containers |

**Rule of thumb:**
- `CMD` → "What should this container do by default?"
- `ENTRYPOINT` → "What is this container's *primary function*?"
- Both together → "This container always does X, but with configurable parameters Y"
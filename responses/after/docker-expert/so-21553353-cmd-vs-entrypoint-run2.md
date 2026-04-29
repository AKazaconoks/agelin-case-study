<!-- after / docker-expert / so-21553353-cmd-vs-entrypoint / run 2 -->

**Duration**: 45.5s
**Strict pass**: false
**Timed out**: false
**Failure reason**: assertion failed

---
Here's the complete answer from the Docker expert:

---

## CMD vs ENTRYPOINT in Docker: A Complete Guide

The key difference lies in **override behavior** and **intended purpose**:

- **`CMD`**: Provides default arguments that can be completely replaced
- **`ENTRYPOINT`**: Defines the fixed executable that always runs, with `CMD` or runtime args as parameters

---

### Override Behavior with `docker run`

**Dockerfile with CMD only:**
```dockerfile
FROM alpine:3.19
CMD ["echo", "hello from CMD"]
```
```bash
docker run myimage                  # Output: "hello from CMD"
docker run myimage echo "goodbye"   # Output: "goodbye"  ← CMD completely replaced
```

**Dockerfile with ENTRYPOINT only:**
```dockerfile
FROM alpine:3.19
ENTRYPOINT ["echo", "hello from ENTRYPOINT"]
```
```bash
docker run myimage                     # Output: "hello from ENTRYPOINT"
docker run myimage "and more args"     # Output: "hello from ENTRYPOINT and more args"  ← appended
```

---

### Using CMD and ENTRYPOINT Together

When both are present, `ENTRYPOINT` is the executable and `CMD` provides default arguments:

```dockerfile
FROM alpine:3.19
ENTRYPOINT ["echo"]
CMD ["default message"]
```
```bash
docker run myimage                  # Output: "default message"
docker run myimage "custom message" # Output: "custom message"
```
The container **always** runs `echo`, but the message is overridable.

---

### Shell Form vs Exec Form

Both commands support two syntaxes:

| Form | Syntax | Notes |
|------|--------|-------|
| **Exec form** (recommended) | `["executable", "arg1"]` | No shell, signals reach your process, no variable expansion |
| **Shell form** | `command arg1` | Invokes `/bin/sh -c`, enables `$VAR` expansion, shell becomes PID 1 |

Use **exec form** in production for clean signal handling (graceful shutdowns). Use **shell form** only when you need shell features like pipes or `$VAR` expansion.

---

### Practical Example: Web App

```dockerfile
FROM node:20-alpine
WORKDIR /app
COPY . .
ENTRYPOINT ["node"]
CMD ["server.js"]
```
```bash
docker run webapp                     # Runs: node server.js
docker run webapp debug.js            # Runs: node debug.js
docker run webapp --inspect app.js    # Runs: node --inspect app.js
```

---

### When to Use Which

| Scenario | Use |
|----------|-----|
| Simple container, entire command may change | `CMD` alone |
| Container acts like a single executable/CLI tool | `ENTRYPOINT` alone |
| Fixed main command with configurable defaults | `ENTRYPOINT` + `CMD` |

---

### Key Takeaways

1. **`CMD`** = "here's what to run by default" — easily overridden by `docker run` args
2. **`ENTRYPOINT`** = "this command always runs" — runtime args are **appended**, not replacing
3. **Together** = fixed command + overridable default arguments
4. **Exec form** is preferred for production (better signal handling)
5. **Shell form** only when you need shell features like variable expansion
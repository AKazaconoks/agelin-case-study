<!-- before / docker-expert / so-21553353-cmd-vs-entrypoint / run 2 -->

**Duration**: 55.0s
**Strict pass**: false
**Timed out**: false
**Failure reason**: assertion failed

---
Here's the docker-expert's answer:

---

## `CMD` vs `ENTRYPOINT` in Dockerfiles

### 1. The Conceptual Difference

**`CMD`** provides **default arguments** that can be freely overridden at runtime. Think of it as: *"what should run if the user doesn't specify anything else."*

**`ENTRYPOINT`** defines the **fixed command** that always runs when the container starts. Think of it as: *"what this container fundamentally does."*

---

### 2. How They Interact When Both Are Specified

When both are present, the final command executed is `ENTRYPOINT + CMD`:

- `ENTRYPOINT` becomes the main executable
- `CMD` provides the default arguments passed to it

---

### 3. How Command-Line Arguments Affect Each

**`CMD` only:**
```dockerfile
CMD ["echo", "Hello World"]
```
- `docker run myimage` → `echo Hello World`
- `docker run myimage ls -la` → `ls -la` (**CMD is completely replaced**)

**`ENTRYPOINT` only:**
```dockerfile
ENTRYPOINT ["echo"]
```
- `docker run myimage Hello World` → `echo Hello World` (args are **appended**)

**Both together:**
```dockerfile
ENTRYPOINT ["echo"]
CMD ["Hello World"]
```
- `docker run myimage` → `echo Hello World`
- `docker run myimage Goodbye` → `echo Goodbye` (only CMD portion is replaced)

---

### 4. Shell Form vs Exec Form

Both support two forms:

| | Exec Form (Recommended) | Shell Form |
|---|---|---|
| Syntax | `CMD ["executable", "arg1"]` | `CMD command arg1` |
| Runs via | Direct execution | `/bin/sh -c` |
| Signal handling | Correct | Broken (signals go to shell, not app) |
| Environment vars | No expansion | Supported |

> **Important**: If `ENTRYPOINT` is in shell form, `CMD` and runtime arguments are **ignored entirely** — the shell form doesn't pass them through.

---

### 5. Practical Examples

**CLI tool container** (container acts like an executable):
```dockerfile
FROM alpine
RUN apk add --no-cache curl
ENTRYPOINT ["curl"]
CMD ["--help"]
```
- `docker run curl-tool` → shows curl help
- `docker run curl-tool -I https://example.com` → runs `curl -I https://example.com`

**Application with configurable options:**
```dockerfile
FROM node:16
COPY . /app
WORKDIR /app
ENTRYPOINT ["node", "server.js"]
CMD ["--port", "3000"]
```
- `docker run webapp` → `node server.js --port 3000`
- `docker run webapp --port 8080 --debug` → `node server.js --port 8080 --debug`

**Flexible base/dev container** (use CMD for maximum flexibility):
```dockerfile
FROM python:3.9
COPY scripts/ /scripts/
WORKDIR /scripts
CMD ["python", "default_script.py"]
```
- `docker run script-runner` → runs default script
- `docker run script-runner bash` → opens shell instead

---

### 6. Best Practices

| Use | When |
|---|---|
| `ENTRYPOINT` alone | Container should behave like a single executable/tool |
| `CMD` alone | Maximum flexibility; users may want to run completely different commands |
| Both together | Fixed application with configurable default arguments |

**Common pitfall — avoid shell form with both:**
```dockerfile
# Bad — CMD and runtime args are ignored when ENTRYPOINT uses shell form
ENTRYPOINT echo
CMD hello
```

**Debugging override:**
```bash
docker run --entrypoint="" myimage bash
```

---

### Summary

- **`CMD`** = "here's what to run by default — feel free to replace it"
- **`ENTRYPOINT`** = "this container always does this specific thing"
- **Both together** = "always run this command, but with these replaceable default arguments"
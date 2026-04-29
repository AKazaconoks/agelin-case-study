<!-- before / docker-expert / so-21553353-cmd-vs-entrypoint / run 3 -->

**Duration**: 87.4s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 87.40s > 60s

---
Here's the full answer from the Docker expert:

---

## `CMD` vs `ENTRYPOINT` in Docker

### The Core Difference

| | `ENTRYPOINT` | `CMD` |
|---|---|---|
| **Purpose** | Defines the *fixed* executable to run | Provides *default* arguments (overridable) |
| **Overridden by** | `docker run --entrypoint` | Any arguments passed to `docker run` |
| **Behavior** | Always executed | Replaced entirely if args are passed to `docker run` |

---

### Two Syntaxes

Both support **exec form** (preferred) and **shell form**:

```dockerfile
# Exec form — runs directly, no shell, signals work correctly
CMD ["python", "app.py"]
ENTRYPOINT ["python", "app.py"]

# Shell form — runs via /bin/sh -c, can cause signal handling issues
CMD python app.py
ENTRYPOINT python app.py
```

**Always prefer exec form** (`["cmd", "arg"]`) — shell form wraps in `/bin/sh -c`, which means `docker stop` signals go to the shell, not your process.

---

### How They Interact

When **both** are specified, `ENTRYPOINT` is the executable and `CMD` provides default arguments:

```dockerfile
ENTRYPOINT ["python", "app.py"]
CMD ["--port", "8080"]
```

| `docker run` command | What runs |
|---|---|
| `docker run myimage` | `python app.py --port 8080` |
| `docker run myimage --port 9090` | `python app.py --port 9090` |
| `docker run --entrypoint /bin/bash myimage` | `/bin/bash` |

---

### Practical Examples

**CMD only** — general-purpose image, full flexibility:
```dockerfile
FROM ubuntu
CMD ["bash"]
# docker run myimage         → runs bash
# docker run myimage ls -la  → runs ls -la (CMD completely replaced)
```

**ENTRYPOINT only** — container as a single-purpose tool:
```dockerfile
FROM python:3.11
COPY app.py .
ENTRYPOINT ["python", "app.py"]
# docker run myimage              → python app.py
# docker run myimage --debug      → python app.py --debug
# docker run myimage --help       → python app.py --help
```

**Both** — fixed executable with sensible defaults:
```dockerfile
FROM nginx
ENTRYPOINT ["nginx"]
CMD ["-g", "daemon off;"]
# docker run myimage                      → nginx -g "daemon off;"
# docker run myimage -g "daemon on;"      → nginx -g "daemon on;"
```

**Wrapper script pattern** — for complex initialization:
```dockerfile
COPY entrypoint.sh /entrypoint.sh
ENTRYPOINT ["/entrypoint.sh"]
CMD ["server", "--port", "8080"]
```

```bash
#!/bin/bash
# entrypoint.sh — run migrations, then hand off to CMD
python manage.py migrate
exec "$@"   # exec replaces shell, preserving signals
```

---

### Decision Guide

- **Need a flexible, general-purpose container?** → Use `CMD` only
- **Container should behave like a single executable/tool?** → Use `ENTRYPOINT` only
- **Fixed app with configurable runtime options?** → Use **both**
- **Need initialization before the main process?** → Use a wrapper script with `ENTRYPOINT` + `exec "$@"`, and `CMD` for defaults

---

### Key Takeaway

> **`ENTRYPOINT`** = the executable that *always* runs.  
> **`CMD`** = default arguments that are *replaced* if you pass anything to `docker run`.  
> **Together** = a fixed executable with overridable defaults.
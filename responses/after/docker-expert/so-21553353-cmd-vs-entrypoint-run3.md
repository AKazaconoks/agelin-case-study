<!-- after / docker-expert / so-21553353-cmd-vs-entrypoint / run 3 -->

**Duration**: 57.7s
**Strict pass**: false
**Timed out**: false
**Failure reason**: assertion failed

---
Here is the docker-expert's complete answer:

---

# CMD vs ENTRYPOINT in Dockerfiles: A Complete Guide

The key difference between `CMD` and `ENTRYPOINT` is **override behavior**: `CMD` provides defaults that can be completely replaced at runtime, while `ENTRYPOINT` sets a fixed command that cannot be overridden (only appended to).

---

## 1. Conceptual Difference

**CMD**: Provides default executable and arguments that can be completely replaced  
**ENTRYPOINT**: Sets the main command that always runs, treating runtime arguments as parameters

```dockerfile
# CMD - can be completely overridden
FROM alpine
CMD ["echo", "hello world"]

# ENTRYPOINT - main command is fixed
FROM alpine
ENTRYPOINT ["echo"]
CMD ["hello world"]
```

---

## 2. Override Behavior at Runtime

**With CMD only:**
```bash
docker run myimage              # Runs: echo "hello world"
docker run myimage ls -la       # Runs: ls -la  (CMD completely replaced)
```

**With ENTRYPOINT only:**
```bash
docker run myimage              # Runs: echo  (no arguments)
docker run myimage hello world  # Runs: echo hello world
```

**With both ENTRYPOINT and CMD:**
```dockerfile
FROM alpine
ENTRYPOINT ["echo"]
CMD ["hello world"]
```
```bash
docker run myimage              # Runs: echo hello world
docker run myimage goodbye      # Runs: echo goodbye  (CMD replaced, ENTRYPOINT kept)
```

---

## 3. Shell Form vs Exec Form

Both commands support two forms:

**Exec form (recommended):**
```dockerfile
CMD ["executable", "param1", "param2"]
ENTRYPOINT ["executable", "param1", "param2"]
```

**Shell form:**
```dockerfile
CMD command param1 param2
ENTRYPOINT command param1 param2
```

Key differences:
- Shell form runs via `/bin/sh -c`, which **breaks signal handling** (PID 1 is the shell, not your process)
- Exec form runs directly, enabling proper `SIGTERM` propagation and graceful shutdown
- Only exec form allows `CMD` to supply default arguments to `ENTRYPOINT`

---

## 4. CMD as Default Arguments to ENTRYPOINT

The most powerful pattern uses both together:

```dockerfile
FROM alpine
ENTRYPOINT ["./entrypoint.sh"]
CMD ["--help"]
```
```bash
docker run myimage                      # Runs: ./entrypoint.sh --help
docker run myimage --verbose start      # Runs: ./entrypoint.sh --verbose start
```

---

## 5. Practical Examples

### CLI Tool Container
```dockerfile
FROM alpine
RUN apk add --no-cache curl
ENTRYPOINT ["curl"]
CMD ["--help"]
```
```bash
docker run curl-container                          # Shows curl help
docker run curl-container -s https://example.com  # Fetches the URL
```

### Web Application with Configurable Args
```dockerfile
FROM node:18-slim
COPY package*.json ./
RUN npm ci --omit=dev
COPY . .
ENTRYPOINT ["node", "server.js"]
CMD ["--port", "3000"]
```
```bash
docker run webapp                         # Starts on port 3000
docker run webapp --port 8080 --debug     # Starts on port 8080 with debug
```

### Flexible Wrapper Script
```dockerfile
FROM alpine
COPY entrypoint.sh /usr/local/bin/
ENTRYPOINT ["/usr/local/bin/entrypoint.sh"]
CMD ["app"]
```
```bash
#!/bin/sh
if   [ "$1" = "app" ];     then exec ./my-application "${@:2}"
elif [ "$1" = "migrate" ]; then exec ./migrate-db
elif [ "$1" = "shell" ];   then exec /bin/sh
else exec "$@"; fi
```
```bash
docker run myapp           # Runs the application
docker run myapp migrate   # Runs DB migration
docker run myapp shell     # Drops into a shell
```

---

## 6. Best Practices

- **Always use exec form** for both `CMD` and `ENTRYPOINT` — shell form prevents proper signal handling.
- Use `exec` inside wrapper shell scripts so your process becomes PID 1.
- `ENTRYPOINT` can still be overridden at runtime with `--entrypoint`:
  ```bash
  docker run --entrypoint /bin/sh myimage
  ```

---

## Summary Decision Matrix

| Scenario | Pattern | Example |
|---|---|---|
| General-purpose base image | `CMD` only | `CMD ["/bin/bash"]` |
| Application with configurable defaults | `ENTRYPOINT` + `CMD` | `ENTRYPOINT ["app"]` / `CMD ["--prod"]` |
| Container as a single executable | `ENTRYPOINT` only | `ENTRYPOINT ["curl"]` |
| Dev/debug image | `CMD` only | `CMD ["python3"]` |

The `ENTRYPOINT` + `CMD` combination is the most common pattern for production application containers — it enforces the executable while keeping arguments flexible.
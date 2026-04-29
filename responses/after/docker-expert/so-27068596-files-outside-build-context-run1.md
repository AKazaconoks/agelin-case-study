<!-- after / docker-expert / so-27068596-files-outside-build-context / run 1 -->

**Duration**: 48.2s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the docker-expert agent's comprehensive answer to this StackOverflow question:

---

## How to Include Files from Outside Docker's Build Context

### The Best Modern Solution: `docker build -f`

The cleanest approach — **no project restructuring required** — is to specify the Dockerfile location with `-f` while setting the build context to a parent directory:

```bash
# From the project root, point to Dockerfile in a subdirectory
docker build -f docker/Dockerfile .
```

**Example project structure:**
```
project/
├── src/
│   └── app.py
├── shared/
│   └── config.json
└── docker/
    └── Dockerfile
```

**`docker/Dockerfile`:**
```dockerfile
FROM python:3.12-slim
WORKDIR /app
COPY src/ ./src/
COPY shared/config.json ./config/
CMD ["python", "src/app.py"]
```

The Dockerfile stays in its subdirectory; the context is the project root. This is the standard, widely-adopted solution.

---

### Docker Compose Equivalent

```yaml
# docker-compose.yml (inside docker/)
services:
  app:
    build:
      context: ..               # parent directory as context
      dockerfile: docker/Dockerfile
```

---

### BuildKit Bind Mounts (files needed only at build time)

```dockerfile
# syntax=docker/dockerfile:1.7
FROM python:3.12-slim
RUN --mount=type=bind,source=../shared,target=/shared \
    cp /shared/config.json /app/
```

---

### Pre-build Copy (the "workaround" you mentioned — still valid)

```bash
#!/bin/bash
mkdir -p docker/build-context
cp -r ../shared docker/build-context/
cp -r src docker/build-context/
docker build -f docker/Dockerfile -t myapp docker/build-context/
rm -rf docker/build-context
```

This works everywhere but creates temporary duplication. Add the temp directory to `.gitignore`.

---

### Trade-offs

| Approach | Pros | Cons |
|---|---|---|
| `docker build -f` | Clean, no duplication | Context path must be set correctly |
| BuildKit mounts | Files never enter final image | Build-time only, requires BuildKit |
| Pre-build copy | Works everywhere | File duplication, cleanup required |
| Compose `context:` | Declarative | Requires Compose |

---

**Recommendation:** Use `docker build -f docker/Dockerfile .` from the project root. It's the canonical solution, requires no file duplication, no restructuring, and works with plain Docker or Compose. Place a `.dockerignore` at the context root to exclude anything you don't want sent to the daemon.
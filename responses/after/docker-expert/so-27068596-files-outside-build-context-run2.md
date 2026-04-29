<!-- after / docker-expert / so-27068596-files-outside-build-context / run 2 -->

**Duration**: 75.9s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 75.86s > 60s

---
Here's the full answer from the docker-expert agent:

---

## Solutions for Including Files Outside Docker's Build Context

Here are all viable approaches, ranked by practicality:

---

### 1. Build from Project Root (Recommended)

Set the build context to the project root and point `-f` at your Dockerfile in the subdirectory.

```bash
# From project root
docker build -f dockerfiles/app1.Dockerfile .
```

**docker-compose.yml** (inside `dockerfiles/`):
```yaml
services:
  app1:
    build:
      context: ..           # project root as context
      dockerfile: dockerfiles/app1.Dockerfile
```

**Dockerfile:**
```dockerfile
FROM node:18-slim
WORKDIR /app
COPY shared-libs/ /app/shared-libs/
COPY common/ /app/common/
COPY app1/ /app/
RUN npm install
CMD ["npm", "start"]
```

**Trade-offs:** Clean and standard, but the entire project root is sent as build context (can be slow for large repos — mitigate with `.dockerignore`).

---

### 2. BuildKit Bind Mounts (Modern Approach)

With BuildKit enabled, use `--mount=type=bind` in `RUN` steps to temporarily access paths outside the context.

```dockerfile
# syntax=docker/dockerfile:1.7
FROM node:18-slim
WORKDIR /app
RUN --mount=type=bind,source=../shared-libs,target=/tmp/shared-libs \
    cp -r /tmp/shared-libs /app/
COPY . /app/app-src/
```

```bash
DOCKER_BUILDKIT=1 docker build -f dockerfiles/app1.Dockerfile .
```

**Trade-offs:** Minimal context, no file duplication — but requires BuildKit (available in Docker 18.09+).

---

### 3. Pre-build Copy Script (Your Fallback — and a Fine One)

Your instinct is correct and widely used in practice.

**`copy-deps.sh`:**
```bash
#!/bin/bash
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT="$(dirname "$SCRIPT_DIR")"

mkdir -p "$SCRIPT_DIR/build-context"
cp -r "$ROOT/shared-libs" "$SCRIPT_DIR/build-context/"
cp -r "$ROOT/common"      "$SCRIPT_DIR/build-context/"
cp -r "$ROOT/app1"        "$SCRIPT_DIR/build-context/"

docker build -f "$SCRIPT_DIR/app1.Dockerfile" "$SCRIPT_DIR/build-context/"
rm -rf "$SCRIPT_DIR/build-context"
```

**`.gitignore`:**
```
dockerfiles/build-context/
```

**Trade-offs:** Works with any Docker version, fast builds, full control — just an extra script to maintain.

---

### 4. Multi-stage with a Shared Base Image

Pre-build a `shared-base` image from the root, then `COPY --from=shared-base` in your app Dockerfile.

```bash
docker build -t shared-base -f - . <<'EOF'
FROM node:18-slim
WORKDIR /deps
COPY shared-libs/ ./shared-libs/
COPY common/ ./common/
EOF
```

```dockerfile
FROM shared-base AS deps
FROM node:18-slim
WORKDIR /app
COPY --from=deps /deps/ /app/
COPY . /app/app-src/
```

**Trade-offs:** Great for monorepos with multiple services sharing the same libs. Adds a separate build step.

---

### Recommendation Summary

| Situation | Best Option |
|---|---|
| Simple setup, build speed not critical | **Option 1** — build from root with `-f` |
| Modern Docker, minimal context needed | **Option 2** — BuildKit bind mounts |
| Any Docker version, maximum control | **Option 3** — pre-build copy script |
| Monorepo with multiple services | **Option 4** — shared base image |

The pre-build script approach you already identified is perfectly valid and commonly used in enterprise environments. Option 1 (build from root with `-f`) is arguably the cleanest if you don't mind the larger build context, and a well-crafted `.dockerignore` file will keep it fast.
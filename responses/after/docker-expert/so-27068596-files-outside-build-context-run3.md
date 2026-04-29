<!-- after / docker-expert / so-27068596-files-outside-build-context / run 3 -->

**Duration**: 85.9s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 85.91s > 60s

---
Here is the docker-expert's full answer:

---

## Approaches to Include Files Outside Docker's Build Context

### Approach 1 (Recommended): Run `docker build` from the Parent Directory with `-f`

The cleanest solution — just move the build context up and point to your Dockerfile explicitly:

```bash
# From your project root (parent of your docker/ subdirectory)
docker build -f docker/Dockerfile .
```

Inside your Dockerfile, paths are now relative to the project root:

```dockerfile
# docker/Dockerfile
ADD ./some/external/file /app/file
COPY ./another/path /app/other
```

**Trade-offs:** Simple, zero extra tooling, works in every CI system. The only "cost" is that your `docker build` command is run from the project root rather than the `docker/` subdirectory — which is the industry standard anyway.

---

### Approach 2: Pre-Build Script with Cleanup

If you absolutely must build from the subdirectory, use a wrapper script:

```bash
#!/usr/bin/env bash
# docker/build.sh
set -euo pipefail

# Copy files into context
cp ../some/external/file ./external_file

# Build
docker build -t myimage .

# Cleanup (runs even on failure via trap)
trap 'rm -f ./external_file' EXIT
```

Then in `.gitignore` (inside `docker/`):
```
external_file
```

**Trade-offs:** More moving parts, easy to forget cleanup or gitignore entries. Use `trap EXIT` to guarantee cleanup on failure.

---

### Approach 3 (Modern): BuildKit `--build-context`

Docker 20.10+ with BuildKit supports named external build contexts:

```bash
docker build \
  --build-context extras=../some/other/dir \
  -f docker/Dockerfile \
  .
```

In your Dockerfile:
```dockerfile
# syntax=docker/dockerfile:1
FROM scratch AS extras
COPY --from=extras . /extras

FROM ubuntu
COPY --from=extras /extras/file /app/file
```

**Trade-offs:** Clean and explicit, but requires Docker 20.10+ and BuildKit enabled (`DOCKER_BUILDKIT=1` or `docker buildx build`).

---

### Approach 4: Docker Compose (Dev Workflows)

```yaml
# docker-compose.yml at project root
services:
  app:
    build:
      context: .          # project root as context
      dockerfile: docker/Dockerfile
```

```bash
docker compose build
```

**Trade-offs:** Great for local dev, but doesn't replace a `docker build` command for all deployment scenarios.

---

### Bottom Line

| Approach | Complexity | Requires |
|---|---|---|
| `-f` flag from parent | Low | Nothing |
| Pre-build script | Medium | Shell + gitignore discipline |
| `--build-context` | Medium | Docker 20.10+, BuildKit |
| Docker Compose | Low | Compose file |

**Start with Approach 1.** It's the standard the Docker community uses for exactly this reason — it requires no restructuring of your project, just a change in *where* you invoke the build command.
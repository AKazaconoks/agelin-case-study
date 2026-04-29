<!-- after / docker-expert / so-22907231-copy-files-host-to-container / run 1 -->

**Duration**: 39.2s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here's the full answer from the docker-expert:

---

## Copying Files from Host to a Docker Container

### Primary Approach: `docker cp`

The standard tool is `docker cp`, which works on both running and stopped containers.

**Syntax:**
```bash
docker cp <src_path> <container>:<dest_path>
docker cp <container>:<src_path> <dest_path>   # reverse: container → host
```

---

### Running vs. Stopped Containers

**Running container:**
```bash
docker run -d --name mycontainer ubuntu:base sleep infinity
docker cp /host/path/file.txt mycontainer:/container/path/
```

**Stopped/created container** (no need to start it first):
```bash
docker create --name mycontainer ubuntu:base
docker cp /host/path/file.txt mycontainer:/container/path/
docker start mycontainer
```

---

### Complete Shell Script Example

```bash
#!/bin/bash
set -euo pipefail

CONTAINER_NAME="${1:-backup-container}"
SOURCE_DIR="${2:-./backup-data}"
DEST_DIR="${3:-/app/data}"
BASE_IMAGE="ubuntu:base"

# Clean up existing container if present
if docker ps -a --format '{{.Names}}' | grep -q "^${CONTAINER_NAME}$"; then
    docker rm -f "$CONTAINER_NAME"
fi

# Create container without starting it
docker create --name "$CONTAINER_NAME" "$BASE_IMAGE" tail -f /dev/null

# Copy files/directories
if [[ -d "$SOURCE_DIR" ]]; then
    docker cp "$SOURCE_DIR/." "$CONTAINER_NAME:$DEST_DIR"
elif [[ -f "$SOURCE_DIR" ]]; then
    docker cp "$SOURCE_DIR" "$CONTAINER_NAME:$DEST_DIR"
else
    echo "Error: Source '$SOURCE_DIR' does not exist"; exit 1
fi

docker start "$CONTAINER_NAME"
echo "Done. Connect with: docker exec -it $CONTAINER_NAME bash"
```

---

### Alternative Approaches & Trade-offs

| Approach | Pros | Cons |
|---|---|---|
| **`docker cp`** | Simple, works on running/stopped containers | One-shot copy, not synced |
| **Bind mount** (`-v /host:/container`) | Real-time sync, no copy step | Ties container to host paths, not production-safe |
| **Named volume + init container** | Persists across restarts, shareable | More complex setup |
| **Multi-stage Dockerfile** | Reproducible, CI/CD-friendly | Requires a rebuild — rules this out for your use case |

---

For a backup-and-restore workflow, **`docker cp` combined with `docker create`** (not `docker run`) is the cleanest solution — it lets you stage files into a container before it even starts, without ever touching a Dockerfile.
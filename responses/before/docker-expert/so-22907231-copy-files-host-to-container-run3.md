<!-- before / docker-expert / so-22907231-copy-files-host-to-container / run 3 -->

**Duration**: 47.1s
**Strict pass**: false
**Timed out**: false
**Failure reason**: assertion failed

---
Here is the docker-expert's answer to your StackOverflow question:

---

# Copying Files from Host to Docker Container

There are several approaches available. Here's a comprehensive overview:

## Primary Approach: `docker cp`

The **`docker cp`** command is the most straightforward solution and ideal for your backup-and-restore use case.

### Basic Syntax
```bash
docker cp <src_path> <container>:<dest_path>
```

### Example Script
```bash
#!/bin/bash
BASE_IMAGE="ubuntu:base"
CONTAINER_NAME="backup-container"
SOURCE_DIR="/path/to/source/files"
DEST_DIR="/app/backup"

# Create and start a container from the base image
docker run -d --name "$CONTAINER_NAME" "$BASE_IMAGE" tail -f /dev/null

# Copy files to the container
docker cp "$SOURCE_DIR" "$CONTAINER_NAME:$DEST_DIR"

# Optionally commit the container as a new image
docker commit "$CONTAINER_NAME" "ubuntu:base-with-backup"

# Clean up
docker rm -f "$CONTAINER_NAME"
```

### Key Points about `docker cp`:
- Works with **both running and stopped containers**
- Preserves file permissions and ownership
- Handles files or entire directories
- **Bidirectional** — host→container or container→host

```bash
# Single file
docker cp ./config.txt mycontainer:/etc/config.txt

# Directory
docker cp ./backup-data mycontainer:/app/

# Container → host
docker cp mycontainer:/var/log/app.log ./logs/
```

---

## Alternative Approaches

### 1. Volume Mounts (at container creation)
```bash
docker run -d --name backup-container \
  -v /host/backup/data:/app/data \
  ubuntu:base tail -f /dev/null
```
- Files are **shared** (not copied) — changes affect both sides
- Must be configured at creation time; cannot be added to an existing container

### 2. Dockerfile `COPY` (rebuild approach)
You mentioned wanting to avoid this, but for completeness:
```dockerfile
FROM ubuntu:base
COPY ./backup-data /app/backup/
```

### 3. Streaming via `tar` + `docker exec` (for large files)
```bash
tar -czf - ./large-backup | docker exec -i mycontainer tar -xzf - -C /app/
```

---

## Why `docker cp` Is Best for Your Case

| Requirement | `docker cp` |
|---|---|
| No Dockerfile rebuild | ✅ |
| Works on stopped containers | ✅ |
| Preserves file attributes | ✅ |
| Easily scriptable | ✅ |

**`docker cp` is the recommended approach** — it fits your backup-and-restore workflow perfectly without requiring image rebuilds or upfront volume configuration.
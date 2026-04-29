<!-- after / docker-expert / so-22907231-copy-files-host-to-container / run 2 -->

**Duration**: 54.1s
**Strict pass**: false
**Timed out**: false
**Failure reason**: assertion failed

---
Here is the docker-expert's answer to your StackOverflow question:

---

## Copying Files from Host to a Docker Container

There are several approaches available. Here's a comprehensive breakdown:

---

## 1. Primary Approach: `docker cp`

The **recommended way** for a backup-and-restore workflow is `docker cp`. It works with both running and stopped containers.

### Basic Syntax
```bash
# Host → Container
docker cp <src_path> <container_name_or_id>:<dest_path>

# Container → Host (reverse direction)
docker cp <container_name_or_id>:<src_path> <dest_path>
```

### Example Script
```bash
#!/bin/bash
set -e

CONTAINER_NAME="backup-container-$(date +%s)"

# Create and start container from your base image
docker run -d --name "$CONTAINER_NAME" ubuntu:base tail -f /dev/null

# Copy files to container
docker cp ./backup-files/. "$CONTAINER_NAME":/opt/backup/
docker cp /host/config.json "$CONTAINER_NAME":/etc/app/config.json

# Fix permissions if needed
docker exec "$CONTAINER_NAME" chmod +x /opt/backup/restore.sh
docker exec "$CONTAINER_NAME" chown -R app:app /opt/backup

# Optionally commit to a new image
docker commit "$CONTAINER_NAME" ubuntu:with-backup-data

# Clean up
docker stop "$CONTAINER_NAME" && docker rm "$CONTAINER_NAME"
```

---

## 2. Alternative Approaches

### A. Bind Mounts — real-time sync (great for development)
```bash
docker run -d --name backup-container \
  -v /host/backup-data:/container/data \
  ubuntu:base tail -f /dev/null
```
Files in `/host/backup-data` are immediately visible inside the container — no copying needed.

### B. Named Volumes — pre-populate via an init container (production-friendly)
```bash
docker volume create backup-data

# Seed the volume from the host
docker run --rm \
  -v backup-data:/data \
  -v /host/backup-files:/source:ro \
  ubuntu:base cp -r /source/. /data/

# Use the populated volume in your main container
docker run -d --name main-container \
  -v backup-data:/opt/backup \
  ubuntu:base
```

### C. Dockerfile COPY — bake files into the image (immutable, reproducible)
```dockerfile
FROM ubuntu:base
COPY backup-files/ /opt/backup/
RUN chmod +x /opt/backup/*.sh
```

---

## 3. Comparison

| Method | Best For | Pros | Cons |
|---|---|---|---|
| `docker cp` | One-time copy / restore | Simple, no rebuild, works stopped | Manual |
| Bind mounts | Dev / live sync | Zero copy, live updates | Host-path coupling |
| Named volumes | Persistent prod data | Docker-managed, portable | More setup |
| Dockerfile | Immutable images | Reproducible | Requires rebuild |

---

## 4. Caveats

**Container must exist** (but need not be running):
```bash
docker create --name temp ubuntu:base
docker cp ./files/. temp:/destination/
docker start temp
```

**Directory vs. contents** — trailing `/.` matters:
```bash
docker cp ./src/. container:/dest/   # copies contents of src into /dest
docker cp ./src   container:/dest/   # creates /dest/src/
```

**File ownership** — fix inside the container after copying:
```bash
docker exec container chown -R user:group /path/to/copied/files
```

**Performance** — for large or frequently updated files, bind mounts are more efficient than repeated `docker cp` calls.

---

**Bottom line**: Use `docker cp` for your backup-and-restore script. It's the simplest solution that requires no changes to your base image and works whether the container is running or stopped.
<!-- after / docker-expert / so-22907231-copy-files-host-to-container / run 3 -->

**Duration**: 37.7s
**Strict pass**: false
**Timed out**: false
**Failure reason**: assertion failed

---
Here's the docker-expert agent's comprehensive answer:

---

## Copying Files Between Host and Docker Container

There are several ways to copy files between a host machine and Docker containers.

### Primary Method: `docker cp`

The most direct way is the `docker cp` command:

```bash
# Host → Container
docker cp /path/to/file.txt mycontainer:/app/file.txt
docker cp /path/to/backup/ mycontainer:/restore/

# Container → Host
docker cp mycontainer:/app/data.db /host/backup/data.db
docker cp mycontainer:/var/log/ /host/logs/
```

**Key flags:**
- `-a, --archive` — preserve uid/gid information
- `-L, --follow-link` — follow symbolic links in the source path

---

### Complete Backup/Restore Script

```bash
#!/bin/bash
set -e

CONTAINER_NAME="restore-container-$(date +%s)"
BASE_IMAGE="ubuntu:base"
BACKUP_DIR="/host/backup"
RESTORE_DIR="/app/restore"

cleanup() {
    docker rm -f "$CONTAINER_NAME" 2>/dev/null || true
}
trap cleanup EXIT

# Start container from base image (tail keeps it alive)
docker run -d --name "$CONTAINER_NAME" "$BASE_IMAGE" tail -f /dev/null

# Create destination directory and copy files in
docker exec "$CONTAINER_NAME" mkdir -p "$RESTORE_DIR"
docker cp "$BACKUP_DIR/." "$CONTAINER_NAME:$RESTORE_DIR/"

# Verify
docker exec "$CONTAINER_NAME" ls -la "$RESTORE_DIR"

# Optionally commit as a new image
docker commit "$CONTAINER_NAME" "ubuntu:restored-$(date +%Y%m%d-%H%M%S)"
```

---

### Alternative: Bind Mounts (often better for scripts)

For ongoing backup/restore work, bind mounts skip the copy step entirely — the host directory is available inside the container immediately:

```bash
docker run -d --name restore-container \
    -v /host/backup:/container/restore \
    ubuntu:base tail -f /dev/null
```

### Alternative: Named Volumes

For data that must outlive the container:

```bash
docker volume create backup-volume

# Populate the volume via a temporary Alpine container
docker run --rm \
    -v backup-volume:/data \
    -v /host/backup:/source:ro \
    alpine sh -c "cp -r /source/. /data/"

# Attach the volume to your real container
docker run -d --name app-container \
    -v backup-volume:/app/data \
    ubuntu:base
```

---

### When to use each approach

| Method | Best for |
|---|---|
| `docker cp` | One-time or scripted file transfers |
| Bind mounts | Active backup/restore; files stay in sync with host |
| Named volumes | Persistent data that survives container removal |
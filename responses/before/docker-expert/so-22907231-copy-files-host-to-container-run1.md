<!-- before / docker-expert / so-22907231-copy-files-host-to-container / run 1 -->

**Duration**: 37.3s
**Strict pass**: false
**Timed out**: false
**Failure reason**: assertion failed

---
Here is the docker-expert's answer:

---

There are several ways to copy files from the host to a Docker container. Here's a comprehensive overview of the available approaches:

## Primary Recommended Approach: `docker cp`

The `docker cp` command is the most straightforward way to copy files between the host and a running container:

```bash
# Copy a file from host to container
docker cp /path/to/host/file.txt container_name:/path/to/destination/

# Copy a directory from host to container
docker cp /path/to/host/directory container_name:/path/to/destination/

# Copy from container to host
docker cp container_name:/path/to/file.txt /path/to/host/destination/
```

### Complete Script Example

Here's a complete script that creates a container from your base image and copies files into it:

```bash
#!/bin/bash

# Create and start a container from your base image
CONTAINER_NAME="backup-container-$(date +%s)"
docker run -d --name "$CONTAINER_NAME" ubuntu:base tail -f /dev/null

# Wait for container to be ready
sleep 2

# Copy files into the container
docker cp ./backup-data "$CONTAINER_NAME":/opt/
docker cp ./config.json "$CONTAINER_NAME":/etc/myapp/

# Optional: Execute commands in the container
docker exec "$CONTAINER_NAME" chown -R root:root /opt/backup-data

# Commit the container to create a new image (optional)
docker commit "$CONTAINER_NAME" ubuntu:base-with-data

# Clean up
docker stop "$CONTAINER_NAME"
docker rm "$CONTAINER_NAME"
```

## Alternative Approaches

### 1. Volume Mounts (Bind Mounts)

Mount host directories directly into the container:

```bash
docker run -d --name mycontainer \
  -v /host/path:/container/path \
  ubuntu:base tail -f /dev/null
```

### 2. Named Volumes

Create a named volume and populate it:

```bash
# Create a volume
docker volume create mydata

# Run a temporary container to populate the volume
docker run --rm -v mydata:/data -v /host/source:/source ubuntu:base \
  cp -r /source/* /data/

# Use the volume in your main container
docker run -d --name mycontainer -v mydata:/opt/data ubuntu:base
```

### 3. Multi-stage Dockerfile

If you need this process repeatedly, consider a multi-stage Dockerfile:

```dockerfile
FROM ubuntu:base as builder
COPY ./source-files /tmp/files

FROM ubuntu:base
COPY --from=builder /tmp/files /opt/data/
```

### 4. Init Containers Pattern

```bash
# Create a data volume
docker volume create shared-data

# Run init container to populate data
docker run --rm -v shared-data:/data -v ./local-files:/source ubuntu:base \
  sh -c "cp -r /source/* /data/"

# Run main container with prepared data
docker run -d -v shared-data:/opt/data ubuntu:base
```

## Important Caveats and Best Practices

**File Permissions:** When using `docker cp`, files retain their original ownership — fix as needed:

```bash
docker cp ./data container_name:/opt/
docker exec container_name chown -R appuser:appgroup /opt/data
```

**Container State:** `docker cp` works with both running and stopped containers.

**Performance:** `docker cp` copies files each time; for frequently changing data, prefer volume mounts.

**Atomic Backup Script:**

```bash
#!/bin/bash
set -e

CONTAINER_NAME="backup-$(date +%Y%m%d_%H%M%S)"

docker run -d --name "$CONTAINER_NAME" ubuntu:base tail -f /dev/null

docker cp ./app-data "$CONTAINER_NAME":/opt/
docker cp ./configs "$CONTAINER_NAME":/etc/myapp/

docker commit "$CONTAINER_NAME" "ubuntu:backup-$(date +%Y%m%d)"

docker stop "$CONTAINER_NAME"
docker rm "$CONTAINER_NAME"
```

For your backup-and-restore scenario, `docker cp` is the best fit — it works with your existing base image without rebuilding and gives you full control over what gets copied and when.
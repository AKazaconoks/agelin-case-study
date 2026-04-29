<!-- after / docker-expert / so-24319662-connect-host-localhost / run 1 -->

**Duration**: 53.1s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the docker-expert agent's full answer:

---

## Connecting from a Docker Container to MySQL Bound Only to `127.0.0.1` on the Host

This is a common Docker networking challenge. Inside a container, `127.0.0.1` refers to the **container's own loopback**, not the host's. Here are all viable approaches:

---

### 1. `host.docker.internal` (Docker Desktop — Windows/macOS)

Docker Desktop provides a magic hostname that resolves to the host:

```bash
# Inside container
mysql -h host.docker.internal -u user -p
```

```yaml
# docker-compose.yml
services:
  nginx:
    image: nginx
    environment:
      - DB_HOST=host.docker.internal
```

**Limitation:** Only works on Docker Desktop. Not available on Linux Docker Engine.

---

### 2. Host Network Mode (Linux only)

```bash
docker run --network host nginx
```

```yaml
services:
  nginx:
    image: nginx
    network_mode: host
```

With `--network host`, the container shares the host's network stack, so `127.0.0.1` inside the container **is** the host's localhost. MySQL is reachable directly.

**Trade-offs:**
- No port isolation — container ports bind directly to the host
- Not available on Docker Desktop (Windows/macOS)

---

### 3. `extra_hosts` with `host-gateway` (Docker 20.10+, all platforms)

```bash
docker run --add-host=host.docker.internal:host-gateway nginx
```

```yaml
services:
  nginx:
    image: nginx
    extra_hosts:
      - "host.docker.internal:host-gateway"
    environment:
      - DB_HOST=host.docker.internal
```

`host-gateway` is a special Docker token that automatically resolves to the host's internal IP from the container's perspective. This is the **most portable** approach across Linux and Docker Desktop.

---

### 4. Bind MySQL to the Docker Bridge Interface

Instead of `0.0.0.0` (exposes everything), bind MySQL only to the Docker bridge IP (typically `172.17.0.1`):

```ini
# /etc/mysql/mysql.conf.d/mysqld.cnf
[mysqld]
bind-address = 172.17.0.1
```

Then connect from inside the container using the gateway IP:

```bash
# Find host gateway IP from inside the container
ip route show default | awk '/default/ {print $3}'
# Typically: 172.17.0.1
mysql -h 172.17.0.1 -u user -p
```

This keeps MySQL unexposed to external networks while allowing container access.

---

### 5. Host Network Mode Is N/A — Use Gateway IP (Linux, custom/overlay networks)

For custom bridge or overlay networks, find the gateway:

```bash
# Inside container
HOST_IP=$(ip route show default | awk '/default/ {print $3}')
mysql -h "$HOST_IP" -u user -p
```

---

### Network Mode Compatibility Matrix

| Method | `bridge` | `host` | `overlay` | `macvlan` | `none` |
|---|---|---|---|---|---|
| `host.docker.internal` | ✅ Desktop only | N/A | ❌ | ❌ | ❌ |
| `host-gateway` in `extra_hosts` | ✅ | ✅ | ✅ | ✅ | ❌ |
| `--network host` | N/A | ✅ | N/A | N/A | N/A |
| Bind MySQL to bridge gateway IP | ✅ | ✅ | ✅ | ❌ | ❌ |

---

### Recommended Approach

| Scenario | Recommended Method |
|---|---|
| Docker Desktop (dev) | `host.docker.internal` |
| Linux, any Docker version ≥ 20.10 | `extra_hosts: host-gateway` |
| Linux, need zero config change | `--network host` |
| Production, security-conscious | Bind MySQL to `172.17.0.1`, use gateway IP |

The cleanest general solution is `extra_hosts` with `host-gateway` — it works on both Linux and Docker Desktop, requires no changes to MySQL, and keeps your container network isolated.
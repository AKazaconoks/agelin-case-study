<!-- after / docker-expert / so-24319662-connect-host-localhost / run 2 -->

**Duration**: 52.9s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the complete answer from the Docker expert:

---

# Connecting to Host MySQL (127.0.0.1) from a Docker Container

There are five viable approaches, ordered by practicality:

---

## 1. Use `host.docker.internal` DNS Name

**Best for:** Docker Desktop on Mac/Windows; Linux with a manual host entry.

### Docker Desktop (Mac/Windows) — works automatically:
```bash
docker run --rm -it mysql:8 mysql -h host.docker.internal -u root -p
```

### Linux — requires `--add-host`:
```bash
docker run --add-host host.docker.internal:host-gateway \
  --rm -it mysql:8 mysql -h host.docker.internal -u root -p
```

**docker-compose.yml (Linux):**
```yaml
services:
  nginx:
    image: nginx:alpine
    extra_hosts:
      - "host.docker.internal:host-gateway"
```

**Caveats:** Linux requires `host-gateway` support (Docker 20.10+). Not available on older Docker versions.

---

## 2. Use `--network host` Mode

**Best for:** Linux-only deployments needing native host networking.

```bash
docker run --network host --rm -it mysql:8 mysql -h 127.0.0.1 -u root -p
```

```yaml
services:
  nginx:
    image: nginx:alpine
    network_mode: host
```

**Trade-offs:**
- Direct `127.0.0.1` access with no NAT overhead
- **Linux only** — does not work on Docker Desktop (Mac/Windows)
- Container ports bind directly to the host; less isolation

---

## 3. Reconfigure MySQL to Bind to the Docker Bridge IP

**Best for:** When you control the MySQL config and want proper isolation.

```bash
# Find the bridge gateway IP (usually 172.17.0.1)
docker network inspect bridge --format='{{(index .IPAM.Config 0).Gateway}}'
```

Update `/etc/mysql/mysql.conf.d/mysqld.cnf`:
```ini
[mysqld]
bind-address = 172.17.0.1   # or 0.0.0.0
```

Optionally restrict with a firewall rule:
```bash
sudo ufw allow from 172.17.0.0/16 to any port 3306
```

Connect from the container:
```bash
docker run --rm -it mysql:8 mysql -h 172.17.0.1 -u root -p
```

**Caveats:** Requires modifying host MySQL config; bridge IP can vary.

---

## 4. Unix Socket Bind Mount

**Best for:** Linux hosts where you want maximum performance and no network changes.

```bash
# Find your socket path
sudo mysql -e "SHOW VARIABLES LIKE 'socket';"

docker run --rm -it \
  -v /var/run/mysqld/mysqld.sock:/var/run/mysqld/mysqld.sock \
  mysql:8 mysql -S /var/run/mysqld/mysqld.sock -u root -p
```

```yaml
services:
  nginx:
    image: nginx:alpine
    volumes:
      - /var/run/mysqld/mysqld.sock:/var/run/mysqld/mysqld.sock
```

**Caveats:** Linux only; socket file permissions must allow the container's user/UID.

---

## 5. Move MySQL into Docker (Recommended for new projects)

The cleanest long-term solution — no host networking hacks needed:

```yaml
services:
  nginx:
    image: nginx:alpine
    depends_on:
      mysql:
        condition: service_healthy
    networks:
      - app-network

  mysql:
    image: mysql:8
    environment:
      MYSQL_ROOT_PASSWORD: secret
      MYSQL_DATABASE: myapp
    volumes:
      - mysql_data:/var/lib/mysql
    networks:
      - app-network
    healthcheck:
      test: ["CMD", "mysqladmin", "ping", "-h", "127.0.0.1"]
      interval: 10s
      timeout: 5s
      retries: 5

volumes:
  mysql_data:

networks:
  app-network:
```

MySQL is then reachable at hostname `mysql` from any container on `app-network`. Fully portable, no host changes needed.

---

## Recommendation Matrix

| Scenario | Best Approach |
|---|---|
| Development on Mac/Windows | `host.docker.internal` (automatic) |
| Development on Linux | `host.docker.internal` + `--add-host host-gateway` |
| Production Linux | Bind MySQL to bridge IP, or containerize it |
| Legacy/unmovable MySQL | Unix socket bind mount |
| New projects | MySQL in Docker via docker-compose |

> **Security note:** Approaches 1–4 give containers access to host services. For production, prefer containerizing MySQL or using explicit network segmentation.
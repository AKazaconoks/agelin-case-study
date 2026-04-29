<!-- before / docker-expert / so-24319662-connect-host-localhost / run 1 -->

**Duration**: 60.6s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 60.57s > 60s

---
Here is the expert answer from the Docker agent:

---

# Connecting to MySQL on Localhost from Docker Container

When MySQL binds only to `127.0.0.1`, it's not accessible from Docker containers using the default bridge network. Here are all the viable approaches with their trade-offs:

---

## 1. Host Network Mode (Simplest, but Limited)

**How it works:** The container shares the host's network namespace, making `localhost` inside the container refer to the actual host.

**Docker Run:**
```bash
docker run --network host nginx:latest
```

**Docker Compose:**
```yaml
version: '3.8'
services:
  nginx:
    image: nginx:latest
    network_mode: host
```

| | |
|---|---|
| ✅ | Simplest — no config changes needed |
| ✅ | Direct `localhost` connectivity |
| ❌ | Container uses host's full network stack (port conflicts possible) |
| ❌ | Reduces isolation |
| ❌ | **Not available on Docker Desktop for Mac/Windows** |

---

## 2. `host-gateway` / `extra_hosts` (Recommended for Development)

Docker provides a special hostname `host.docker.internal` that resolves to the host's IP as seen from containers.

**Docker Run:**
```bash
docker run --add-host=host.docker.internal:host-gateway nginx:latest
```

**Docker Compose:**
```yaml
version: '3.8'
services:
  nginx:
    image: nginx:latest
    extra_hosts:
      - "host.docker.internal:host-gateway"
```

Then connect to MySQL using `host.docker.internal` instead of `localhost`.

> **Note:** Docker Desktop for Mac/Windows provides `host.docker.internal` automatically without extra config.

| | |
|---|---|
| ✅ | Maintains container isolation |
| ✅ | Works cross-platform |
| ❌ | Still requires MySQL to bind beyond `127.0.0.1` (see approach #3) |
| ❌ | Requires changing connection strings |

---

## 3. Reconfigure MySQL Bind Address

Change MySQL to bind to `0.0.0.0` or the Docker bridge IP, then use approach #2 to reach it.

**`/etc/mysql/mysql.conf.d/mysqld.cnf`:**
```ini
[mysqld]
bind-address = 0.0.0.0
# or more restrictively:
# bind-address = 172.17.0.1
```

Restart MySQL after editing, then lock it down with firewall rules:
```bash
# Only allow connections from Docker bridge subnet
ufw allow from 172.17.0.0/16 to any port 3306
```

| | |
|---|---|
| ✅ | Most flexible — pairs well with approach #2 |
| ❌ | Requires MySQL restart |
| ❌ | Exposes MySQL to network without firewall mitigation |

---

## 4. Unix Socket Volume Mount (Linux Only, Best Security)

Mount the MySQL Unix socket from the host directly into the container.

**Docker Run:**
```bash
docker run -v /var/run/mysqld/mysqld.sock:/var/run/mysqld/mysqld.sock nginx:latest
```

**Docker Compose:**
```yaml
version: '3.8'
services:
  nginx:
    image: nginx:latest
    volumes:
      - /var/run/mysqld/mysqld.sock:/var/run/mysqld/mysqld.sock
```

Connect using the socket path instead of a TCP host/port.

| | |
|---|---|
| ✅ | No network exposure whatsoever |
| ✅ | Better performance than TCP |
| ✅ | No MySQL reconfiguration needed |
| ❌ | Linux only — no Windows support |
| ❌ | App must support Unix socket connections |

---

## Security Considerations

1. **Restrict MySQL users by source IP** when opening the bind address:
   ```sql
   CREATE USER 'app_user'@'172.17.0.%' IDENTIFIED BY 'secure_password';
   GRANT SELECT, INSERT, UPDATE ON mydb.* TO 'app_user'@'172.17.0.%';
   ```

2. **Firewall the port** if binding to `0.0.0.0` — only allow the Docker bridge subnet.

3. **Use SSL/TLS** for MySQL connections when traffic crosses network boundaries.

---

## Recommended Summary

| Scenario | Best Approach |
|---|---|
| Linux development | #2 + #3, or #4 (sockets) |
| Mac/Windows development | #2 + #3 (host-gateway is automatic) |
| Production | Run MySQL in a container on a shared Docker network, or use Unix sockets on Linux |
| Need zero config | #1 (host network) — Linux only |

For most development setups, **approach #2 (`extra_hosts: host-gateway`) combined with #3 (setting `bind-address = 0.0.0.0` + firewall)** is the sweet spot: clean isolation, cross-platform, minimal configuration.
<!-- after / docker-expert / so-24319662-connect-host-localhost / run 3 -->

**Duration**: 58.4s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the full answer from the Docker expert agent:

---

There are several approaches to connect from a Docker container to a MySQL service that's bound only to `127.0.0.1` on the host. Each has different trade-offs for security, portability, and complexity.

---

## 1. Use `--network host` Mode

The simplest approach — the container shares the host's network stack directly.

```bash
docker run --network host nginx:alpine
```

Inside the container, MySQL is reachable at `127.0.0.1:3306` exactly as if you were on the host:

```bash
mysql -h 127.0.0.1 -P 3306 -u myuser -p
```

**Trade-offs:**
- **Pro:** Works immediately, no MySQL config changes needed; best performance (no NAT)
- **Con:** Container exposes all ports directly on the host (security risk)
- **Con:** Not available on Docker Desktop for Mac/Windows (silently ignored there)

---

## 2. Use `host.docker.internal` DNS Name

Docker provides a special hostname that resolves to the host from within containers.

```bash
# Linux (Docker 20.10+) — must explicitly add the host entry:
docker run --add-host host.docker.internal:host-gateway nginx:alpine

# Mac/Windows Docker Desktop — works out of the box:
docker run nginx:alpine
```

Inside the container:
```bash
mysql -h host.docker.internal -P 3306 -u myuser -p
```

**Critical caveat:** `host.docker.internal` resolves to the host's bridge-facing IP — but MySQL bound only to `127.0.0.1` will still **reject** connections arriving on that interface. You must also fix MySQL's `bind-address` (see option 3) for this to work.

---

## 3. Make MySQL Listen on the Docker Bridge IP (Recommended for Production)

Find your Docker bridge gateway IP:
```bash
docker network inspect bridge | grep "Gateway"
# Typically: 172.17.0.1
```

Edit MySQL config (`/etc/mysql/mysql.conf.d/mysqld.cnf` or `/etc/my.cnf`):
```ini
[mysqld]
# Bind to localhost AND the Docker bridge interface:
bind-address = 127.0.0.1,172.17.0.1
# Or permissively (less secure):
# bind-address = 0.0.0.0
```

Restart MySQL:
```bash
sudo systemctl restart mysql
```

From inside the container, connect to the gateway IP:
```bash
mysql -h 172.17.0.1 -P 3306 -u myuser -p
```

Or dynamically discover the gateway:
```bash
MYSQL_HOST=$(ip route | awk '/default/ { print $3 }')
mysql -h "$MYSQL_HOST" -P 3306 -u myuser -p
```

---

## Security Considerations

**Restrict MySQL user by host** (critical if MySQL listens beyond 127.0.0.1):
```sql
CREATE USER 'appuser'@'172.17.0.%' IDENTIFIED BY 'password';
GRANT SELECT, INSERT, UPDATE, DELETE ON myapp.* TO 'appuser'@'172.17.0.%';
```

**Firewall to limit exposure:**
```bash
sudo ufw allow from 172.17.0.0/16 to any port 3306
sudo ufw deny 3306
```

---

## Recommended Approach by Use Case

| Scenario | Approach |
|---|---|
| Development / quick testing | `--network host` |
| Mac/Windows Docker Desktop | `host.docker.internal` + fix `bind-address` |
| Linux production | Bind MySQL to `172.17.0.1` + restricted MySQL user |

**Complete production example:**
```bash
# 1. Configure MySQL
echo "bind-address = 127.0.0.1,172.17.0.1" >> /etc/mysql/mysql.conf.d/mysqld.cnf
sudo systemctl restart mysql

# 2. Create restricted MySQL user
mysql -u root -p <<EOF
CREATE USER 'appuser'@'172.17.0.%' IDENTIFIED BY 'secure_password';
GRANT SELECT, INSERT, UPDATE, DELETE ON myapp.* TO 'appuser'@'172.17.0.%';
FLUSH PRIVILEGES;
EOF

# 3. Run container with env vars pointing at the bridge gateway
docker run -d --name nginx-app \
  -e DB_HOST=172.17.0.1 \
  -e DB_USER=appuser \
  -e DB_PASS=secure_password \
  nginx:alpine
```

This works reliably across Linux environments, maintains security boundaries, and integrates cleanly with container orchestration.
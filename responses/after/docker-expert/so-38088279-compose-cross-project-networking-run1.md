<!-- after / docker-expert / so-38088279-compose-cross-project-networking / run 1 -->

**Duration**: 31.6s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the answer from the docker-expert agent:

---

## How to communicate between two separate docker-compose projects

The canonical solution is a **shared external Docker network**. This gives you stable DNS-based service discovery — no fixed IPs needed.

### 1. Create the shared network (once)

```bash
docker network create shared-network
```

### 2. Reference it in both compose files

**`~/api/docker-compose.yml`**
```yaml
version: '3.8'

services:
  api:
    image: my-api:latest
    ports:
      - "8080:8080"
    networks:
      - shared-network

networks:
  shared-network:
    external: true
```

**`~/front/docker-compose.yml`**
```yaml
version: '3.8'

services:
  frontend:
    image: my-frontend:latest
    ports:
      - "3000:3000"
    networks:
      - shared-network

networks:
  shared-network:
    external: true
```

### 3. Start both projects

```bash
cd ~/api   && docker compose up -d
cd ~/front && docker compose up -d
```

### 4. Verify connectivity

```bash
docker exec -it front-frontend-1 nslookup api
docker exec -it front-frontend-1 curl http://api:8080/health
```

---

### Why this beats fixed IPs

- **DNS resolution**: `frontend` reaches `api` at `http://api:8080` — Docker's internal DNS resolves service names across the shared network automatically.
- **No brittle hardcoding**: Containers can restart or rescale without breaking connectivity.
- **Survives restarts**: The external network persists across `docker compose down/up` cycles.
- **Scales cleanly**: Works with `--scale api=3` — DNS round-robins across replicas automatically.

### Caveats

- The `docker network create shared-network` command must run **before** either compose project starts.
- Service names must be **unique** across all projects sharing the network.
- Avoid `network_mode: host` on services that need cross-project communication — it bypasses Docker networking entirely.
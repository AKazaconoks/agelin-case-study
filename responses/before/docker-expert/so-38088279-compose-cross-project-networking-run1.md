<!-- before / docker-expert / so-38088279-compose-cross-project-networking / run 1 -->

**Duration**: 37.9s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the docker-expert's full answer:

---

## How to enable communication between containers across different docker-compose projects

The best approach is to use **shared external networks**. This is more reliable than fixed IP addresses and is the recommended modern approach.

---

### Method 1: Shared External Networks (Recommended)

**Step 1 — Create the shared network once:**

```bash
docker network create shared-network
```

**Step 2 — Reference it in both compose files:**

`~/api/docker-compose.yml`:
```yaml
version: '3.8'

services:
  api:
    image: my-api-image
    container_name: api-service
    ports:
      - "3000:3000"
    networks:
      - shared-network
      - default

networks:
  shared-network:
    external: true
```

`~/front/docker-compose.yml`:
```yaml
version: '3.8'

services:
  frontend:
    image: my-frontend-image
    container_name: frontend-service
    ports:
      - "8080:80"
    networks:
      - shared-network
      - default
    environment:
      - API_URL=http://api-service:3000  # use the container_name directly

networks:
  shared-network:
    external: true
```

**Step 3 — Bring both stacks up:**

```bash
cd ~/api && docker-compose up -d
cd ~/front && docker-compose up -d
```

Containers on the same external network can address each other by their **`container_name`** — no IP lookup required.

---

### Method 2: Fixed IP Addresses (if you really need them)

```bash
docker network create --driver bridge --subnet=172.20.0.0/16 fixed-ip-network
```

`~/api/docker-compose.yml`:
```yaml
services:
  api:
    networks:
      fixed-ip-network:
        ipv4_address: 172.20.0.10
networks:
  fixed-ip-network:
    external: true
```

`~/front/docker-compose.yml`:
```yaml
services:
  frontend:
    environment:
      - API_URL=http://172.20.0.10:3000
    networks:
      fixed-ip-network:
        ipv4_address: 172.20.0.20
networks:
  fixed-ip-network:
    external: true
```

This works, but is fragile — if subnets overlap or the network is recreated the IPs may conflict. Prefer service-name resolution from Method 1.

---

### Key points

| Concern | Answer |
|---|---|
| Service discovery | Use `container_name`; it resolves automatically on a shared network |
| Isolation | Keep `default` network too so each project's internal traffic stays private |
| Ordering | Create the external network **before** `docker-compose up` on either project |
| Uniqueness | `container_name` values must be unique across all projects sharing the network |

**Verify it works:**
```bash
docker exec frontend-service curl http://api-service:3000/health
```
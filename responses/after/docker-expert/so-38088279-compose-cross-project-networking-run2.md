<!-- after / docker-expert / so-38088279-compose-cross-project-networking / run 2 -->

**Duration**: 44.0s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the complete answer from the docker-expert agent:

---

## Recommended Solution: Shared External Network

The modern approach is to create a **shared external Docker network** that both compose projects join. Containers can then reach each other by **service name** — no fixed IPs needed.

---

### Step 1 — Create the shared network (once)

```bash
docker network create shared-network
```

---

### `~/api/docker-compose.yml`

```yaml
version: '3.8'

services:
  api:
    image: node:18-alpine
    container_name: my-api
    ports:
      - "3001:3000"
    networks:
      - shared-network

networks:
  shared-network:
    external: true   # <-- tells Compose this network already exists
```

---

### `~/front/docker-compose.yml`

```yaml
version: '3.8'

services:
  frontend:
    image: node:18-alpine
    container_name: my-frontend
    ports:
      - "8080:8080"
    networks:
      - shared-network

networks:
  shared-network:
    external: true   # <-- same network, same key
```

Inside the `frontend` container, you can now reach the API at `http://api:3000` — Docker's embedded DNS resolves the service name automatically.

---

### Step 2 — Start both stacks

```bash
# From ~/api
cd ~/api && docker-compose up -d

# From ~/front
cd ~/front && docker-compose up -d
```

---

### Verification

```bash
# Confirm both containers joined the network
docker network inspect shared-network --format='{{range .Containers}}{{.Name}} {{end}}'

# Test container-to-container resolution directly
docker exec my-frontend wget -qO- http://api:3000/health
```

---

### Why fixed IPs are an anti-pattern

| Problem | Detail |
|---|---|
| **Not portable** | A hardcoded IP breaks across environments (dev, CI, prod) |
| **Collision risk** | Another network may already use that subnet |
| **Maintenance burden** | Manual IP management doesn't scale as services grow |

Docker's built-in DNS (service name = hostname) is the right tool — it always resolves to the live container's current IP, automatically.

---

### Key points

- `external: true` in the `networks:` block tells Compose **not** to create or delete the network — it must exist beforehand.
- The network survives `docker-compose down` because Compose didn't create it; tear it down manually only with `docker network rm shared-network`.
- Each project remains fully independent (separate lifecycle, separate `docker-compose down`) while still sharing connectivity.
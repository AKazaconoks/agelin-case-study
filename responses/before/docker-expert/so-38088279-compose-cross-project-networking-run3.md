<!-- before / docker-expert / so-38088279-compose-cross-project-networking / run 3 -->

**Duration**: 41.4s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here's the complete answer from the Docker expert:

---

## How to communicate between two separate docker-compose projects

The recommended approach is to use a **shared external network**. This lets containers across projects find each other by DNS name — no fixed IPs needed.

---

### Step 1: Create a shared network (once)

```bash
docker network create shared-network
```

---

### Step 2: Declare it in `~/api/docker-compose.yml`

```yaml
services:
  api:
    image: ...
    container_name: my-api       # explicit name = predictable hostname
    ports:
      - "3000:3000"
    networks:
      - shared-network

networks:
  shared-network:
    external: true               # tells Compose: don't create it, just attach
```

---

### Step 3: Declare it in `~/front/docker-compose.yml`

```yaml
services:
  frontend:
    image: ...
    container_name: my-frontend
    environment:
      - API_URL=http://my-api:3000   # reference the API by its container_name
    networks:
      - shared-network

networks:
  shared-network:
    external: true
```

---

### Step 4: Start both projects

```bash
cd ~/api   && docker-compose up -d
cd ~/front && docker-compose up -d
```

From the frontend container, `http://my-api:3000` will now resolve correctly via Docker's internal DNS.

---

### Key caveats

| Topic | Detail |
|---|---|
| **`container_name`** | Set it explicitly so the hostname is predictable. Without it, Compose auto-generates `projectdir_service_1`. |
| **Project name** | Compose uses the directory name as project name by default. Override with `-p` or `COMPOSE_PROJECT_NAME=`. |
| **Verify** | `docker network inspect shared-network` lists all containers on the network. |
| **Startup order** | Create the network before running either `up`. If you tear everything down, re-create it before the next `up`. |

---

### Why not fixed IPs?

You *can* assign a static `ipv4_address` in the compose file, but it requires you to also lock down the subnet in `ipam.config`. It's brittle, doesn't scale, and offers no advantage over DNS-based names. Stick with the shared external network + `container_name` approach.
<!-- before / docker-expert / so-38088279-compose-cross-project-networking / run 2 -->

**Duration**: 39.5s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the docker-expert's answer:

---

# How to Enable Communication Between Separate Docker Compose Projects

When you have separate `docker-compose.yml` files in different projects, the recommended approach is to use **shared external networks** rather than trying to assign fixed IP addresses. This provides better service discovery and follows Docker's networking best practices.

## 1. Recommended Approach: Shared External Networks

Create a shared Docker network that both compose projects join, allowing containers to communicate using **service names as hostnames** — no IP management needed.

### Step 1: Create an External Network

```bash
docker network create shared-network
```

### Step 2: Configure Both Compose Files

**`~/api/docker-compose.yml`:**
```yaml
version: '3.8'

services:
  api:
    build: .
    ports:
      - "3000:3000"
    networks:
      - shared-network
      - default

networks:
  shared-network:
    external: true
```

**`~/front/docker-compose.yml`:**
```yaml
version: '3.8'

services:
  frontend:
    build: .
    ports:
      - "8080:8080"
    environment:
      - API_URL=http://api:3000   # Use the service name as hostname
    networks:
      - shared-network
      - default

networks:
  shared-network:
    external: true
```

### Step 3: Start Both Projects

```bash
cd ~/api   && docker-compose up -d
cd ~/front && docker-compose up -d
```

## 2. Service Discovery

Once both projects share the network, Docker's internal DNS resolves service names automatically:
- Frontend → API: `http://api:3000`
- API → Frontend: `http://frontend:8080`

No `docker inspect`, no hardcoded IPs.

## 3. Alternative: Fixed IP Addresses

If you truly need fixed IPs, create the network with an explicit subnet:

```bash
docker network create --driver bridge --subnet=172.20.0.0/16 shared-network
```

Then assign static addresses in each compose file:

```yaml
# in ~/api/docker-compose.yml
networks:
  shared-network:
    ipv4_address: 172.20.0.10

# in ~/front/docker-compose.yml
networks:
  shared-network:
    ipv4_address: 172.20.0.20
```

This is rarely necessary — prefer service-name discovery unless you have a specific reason.

## 4. Verifying the Connection

```bash
docker exec my_frontend_container wget -qO- http://api:3000
docker exec my_api_container    wget -qO- http://frontend:8080
```

## 5. Teardown

```bash
cd ~/api   && docker-compose down
cd ~/front && docker-compose down
docker network rm shared-network
```

---

**Why this beats `docker inspect` + hardcoded IPs:**

| | Shared network | Fixed IP | `docker inspect` |
|---|---|---|---|
| Survives container restarts | Yes | Yes | No |
| Human-readable addressing | Yes (names) | No (IPs) | No |
| Docker best practice | Yes | Rarely needed | No |
| Zero extra config | Yes | Needs subnet planning | No |

The `external: true` network declaration is the canonical, production-ready solution for cross-project Docker Compose communication.
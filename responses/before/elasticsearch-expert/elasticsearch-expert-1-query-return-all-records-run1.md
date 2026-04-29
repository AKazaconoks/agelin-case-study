<!-- before / elasticsearch-expert / elasticsearch-expert-1-query-return-all-records / run 1 -->

**Duration**: 29.0s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the answer from the Elasticsearch expert:

---

## Correct Way to Retrieve All Documents

### 1. GET Request with JSON Body (Recommended)

```bash
curl -X GET "localhost:9200/foo/_search?pretty" -H 'Content-Type: application/json' -d'
{
  "query": {
    "match_all": {}
  }
}'
```

Or in Kibana Dev Tools:
```
GET /foo/_search
{
  "query": {
    "match_all": {}
  }
}
```

### 2. URL-only shorthand

```
GET /foo/_search?q=*:*&pretty
```

Your original syntax was incorrect — for a URL query string, use `q=*:*`, not JSON in the URL.

---

## Critical Caveat: Default Size Limit

Elasticsearch returns only **10 documents by default**. Use the `size` parameter to get more:

```
GET /foo/_search?q=*:*&size=100&pretty
```

Or in the body:
```json
{
  "query": { "match_all": {} },
  "size": 1000
}
```

The hard cap is **10,000** per request. For larger datasets:

| Approach | Best for |
|---|---|
| `from` / `size` | Small paginated browsing |
| **Search After** + sort | Large paginated result sets (7.x+) |
| **Scroll API** | Full dataset export (deprecated for new use in 7.x+) |

---

## Quick count check

```bash
curl "localhost:9200/foo/_count?pretty"
```

Run this first to know how many documents you're actually dealing with before fetching.
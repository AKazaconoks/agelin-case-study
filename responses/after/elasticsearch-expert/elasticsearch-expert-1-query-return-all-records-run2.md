<!-- after / elasticsearch-expert / elasticsearch-expert-1-query-return-all-records / run 2 -->

**Duration**: 26.4s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here's the answer from the Elasticsearch expert:

---

## Retrieving All Records in Elasticsearch

The syntax in your URL attempt is incorrect. Here's what actually works:

### Simplest approach — no query body needed
```
http://localhost:9200/foo/_search?pretty=true
```
`match_all` is the default when no query is specified.

### Explicit match_all (DSL — recommended)
```json
GET foo/_search
{
  "query": {
    "match_all": {}
  }
}
```

---

### Key caveat: the `size` default is 10

Elasticsearch only returns **10 documents by default**. To get more:

```json
GET foo/_search
{
  "size": 1000,
  "query": {
    "match_all": {}
  }
}
```

Or via URL: `?size=1000&pretty=true`

The hard cap is **10,000** (controlled by `index.max_result_window`).

---

### For datasets larger than 10K docs — use `search_after`

```json
GET foo/_search
{
  "size": 1000,
  "sort": [{ "_id": "asc" }],
  "query": { "match_all": {} }
}
```

Paginate by passing the last hit's sort value in a `"search_after"` field on subsequent requests. The old Scroll API is deprecated in 7.x and removed in 8.x, so `search_after` is the modern approach.

---

**Design note:** The correct syntax is `"match_all": {}` (empty object) — not `'matchAll': {''}` as in your original URL.
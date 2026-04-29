<!-- after / elasticsearch-expert / elasticsearch-expert-4-must-vs-should-bool-query / run 2 -->

**Duration**: 33.9s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the answer from the Elasticsearch expert:

---

## `must` vs `should` in Elasticsearch Bool Queries

### The Four Bool Clauses

| Clause | Logic | Scoring | Caching |
|---|---|---|---|
| **`must`** | AND — all must match | Yes, contributes to score | No |
| **`filter`** | AND — all must match | No | Yes (faster) |
| **`should`** | OR — at least one (or `minimum_should_match`) | Yes, boosts score | No |
| **`must_not`** | NOT — none must match | No | Yes |

### Should you use `must` for required conditions?

**Yes**, `must` enforces required conditions — but for your use case (exact-match fields + range filter) **`filter` is better**. Since you're matching structured data without needing relevance scoring, `filter` is faster (clauses are cached) and avoids unnecessary score computation.

### Two Problems with Your Original Query

1. **Deprecated syntax**: `filtered` was removed in Elasticsearch 5.x. Use a top-level `bool` query instead.
2. **Wrong structure**: `must` (and `filter`) must contain an **array** `[]`, not bare objects back-to-back.

### Corrected Modern Query

```json
POST your_index/_search
{
  "query": {
    "bool": {
      "filter": [
        { "term":  { "type":    1  } },
        { "term":  { "totals":  14 } },
        { "term":  { "groupId": 3  } },
        { "range": { "expires": { "gte": "now" } } }
      ]
    }
  }
}
```

All four conditions must match, results with `expires < now` are excluded, and no scoring overhead is incurred.

### When to combine `must` + `filter`

If you ever add full-text search alongside your exact conditions, split them:

```json
"bool": {
  "must": [
    { "match": { "description": "some search text" } }
  ],
  "filter": [
    { "term":  { "type": 1 } },
    { "range": { "expires": { "gte": "now" } } }
  ]
}
```

`must` handles the text search (where relevance score matters); `filter` handles the exact/range conditions (cached, no scoring).
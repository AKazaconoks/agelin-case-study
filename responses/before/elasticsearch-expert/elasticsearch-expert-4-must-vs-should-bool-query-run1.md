<!-- before / elasticsearch-expert / elasticsearch-expert-4-must-vs-should-bool-query / run 1 -->

**Duration**: 39.6s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the answer from the Elasticsearch expert:

---

## `must` vs `should` in Elasticsearch Bool Queries

### Core Difference

| Clause | Behavior | Scoring | Logic |
|--------|----------|---------|-------|
| `must` | Document **must** match | Contributes to `_score` | AND |
| `should` | Document **should** match (at least one by default) | Contributes to `_score` | OR |
| `filter` | Document **must** match | **No scoring** (cached, fast) | AND |

---

### Should you use `must` for "only results that match"?

Yes — but for your case (exact term matches + date range), **`filter` context is better** than `must`:

- Filters are **cached** for repeat queries
- They don't waste time computing relevance scores you don't need
- Faster execution overall

---

### Problems with your original query

1. `filtered` wrapper is **deprecated** (removed in ES 5.0+) — use `bool` directly
2. Multiple `must` clauses need to be an **array `[]`**, not sibling keys
3. For pure exact-match/range conditions, use `filter` not `must`

---

### Corrected Modern Query

```json
{
  "query": {
    "bool": {
      "filter": [
        { "term": { "type": 1 } },
        { "term": { "totals": 14 } },
        { "term": { "groupId": 3 } },
        {
          "range": {
            "expires": {
              "gte": "now"
            }
          }
        }
      ]
    }
  }
}
```

---

### When to combine `must` + `filter`

If you also have a **full-text search** component (where scoring matters), combine both:

```json
{
  "query": {
    "bool": {
      "must": [
        { "match": { "description": "important content" } }
      ],
      "filter": [
        { "term": { "type": 1 } },
        { "term": { "totals": 14 } },
        { "term": { "groupId": 3 } },
        { "range": { "expires": { "gte": "now" } } }
      ]
    }
  }
}
```

**Rule of thumb:** Use `filter` for exact/range/boolean conditions, `must` only when relevance scoring matters (e.g., full-text `match` queries). The `now` keyword in `range` works as expected for date math.
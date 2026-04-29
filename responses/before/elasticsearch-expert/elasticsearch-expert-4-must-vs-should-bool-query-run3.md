<!-- before / elasticsearch-expert / elasticsearch-expert-4-must-vs-should-bool-query / run 3 -->

**Duration**: 45.0s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the expert answer to your Elasticsearch bool query question:

---

## `must` vs `should` (and more) in Elasticsearch Bool Queries

### The Four Bool Clauses

| Clause | Documents must match? | Affects `_score`? | Cacheable? |
|---|---|---|---|
| `must` | Yes — ALL conditions | Yes | No |
| `should` | At least one (OR logic) | Yes | No |
| `must_not` | None (exclusion) | No | Yes |
| `filter` | Yes — ALL conditions | No | Yes |

**`must`** — All conditions must be satisfied AND relevance scoring is calculated.

**`should`** — Acts like OR logic. Documents matching more `should` clauses get a higher score. Use `minimum_should_match` to require at least N matches.

**`filter`** — Like `must`, but **no scoring is calculated**. This makes it faster and the results are cached. This is the right choice when you just want exact matches.

---

### For Your Use Case: Use `filter`, Not `must`

Since you only want to match exact terms and a date range (and don't need relevance scoring), **`filter` is the better choice** — it's faster and cacheable.

---

### Problems with Your Original Query

1. **`filtered` query is deprecated** — removed in Elasticsearch 5.x.
2. **Duplicate `"term"` keys** in the same JSON object is invalid — the last one wins and the rest are silently ignored.
3. Multiple conditions require an **array**, not repeated keys.

---

### Corrected Modern Query

Using `filter` (recommended — no scoring needed):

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

Using `must` (if you also need relevance scoring):

```json
{
  "query": {
    "bool": {
      "must": [
        { "term": { "type": 1 } },
        { "term": { "totals": 14 } },
        { "term": { "groupId": 3 } },
        {
          "range": {
            "expires": { "gte": "now" }
          }
        }
      ]
    }
  }
}
```

> **Key fix:** Each condition is a **separate object in an array** — not repeated keys in one object.

---

### Combining All Clause Types

```json
{
  "query": {
    "bool": {
      "filter": [
        { "term": { "type": 1 } },
        { "term": { "groupId": 3 } }
      ],
      "must": [
        { "match": { "description": "important content" } }
      ],
      "should": [
        { "term": { "priority": "high" } },
        { "term": { "featured": true } }
      ],
      "must_not": [
        { "term": { "status": "deleted" } }
      ],
      "minimum_should_match": 1
    }
  }
}
```

---

### Date Filtering with `now`

`"gte": "now"` filters out documents where `expires` is in the past — exactly what you need. You can also use `"gte": "now/d"` to round to the start of the current day.

---

**TL;DR:** Use `filter` (not `must`) for exact term/range matching when you don't need scoring. Always pass multiple conditions as a JSON **array**, not repeated keys.
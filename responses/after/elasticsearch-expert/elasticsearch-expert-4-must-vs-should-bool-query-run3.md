<!-- after / elasticsearch-expert / elasticsearch-expert-4-must-vs-should-bool-query / run 3 -->

**Duration**: 33.7s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the answer from the Elasticsearch expert:

---

## Bool query clause differences

**`must`**: All conditions are required AND affect relevance scoring. Documents must match every clause, and each clause contributes to the `_score`.

**`should`**: Optional conditions that boost relevance when matched. At least one `should` clause must match UNLESS there are `must` or `filter` clauses present (then `should` becomes a pure scoring boost).

**`must_not`**: Exclusion conditions that do NOT affect scoring. Documents matching any `must_not` clause are eliminated from results.

**`filter`**: Required conditions that do NOT affect scoring. Same logical behavior as `must` but runs in filter context — cacheable and faster for exact-value matching.

---

## Answer to your main question

Yes, if you **ONLY** want results that contain your terms, use `must` — or better yet, use **`filter`** for exact-value conditions like yours since scoring is irrelevant for `term` and `range` queries.

---

## Corrected modern query

```json
{
  "query": {
    "bool": {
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

Key fixes from your original:
- Replaced the deprecated `filtered` query with a top-level `bool`
- Used `filter` instead of `must` for better performance (no scoring overhead)
- Put multiple conditions in an **array** `[...]` — this is required syntax
- Your original had multiple `"term"` keys inside a single object, which is **invalid JSON** (duplicate keys)

---

## Multiple clauses syntax

Both `must` and `filter` accept arrays for multiple conditions:

```json
{
  "bool": {
    "must": [
      { "term": { "field1": "value1" } },
      { "match": { "field2": "search text" } }
    ],
    "filter": [
      { "range": { "price": { "gte": 10 } } },
      { "term": { "status": "active" } }
    ]
  }
}
```

---

## Performance guidance

| Use case | Clause to use | Reason |
|---|---|---|
| Exact-value matching (`term`, `terms`) | `filter` | Cacheable, no scoring overhead |
| Date/range filtering | `filter` | Same — scoring is irrelevant |
| Full-text search (`match`, `multi_match`) | `must` | Scoring contribution matters |
| Exclusions | `must_not` | Efficient elimination |

**Your use case** (exact terms + date range) is a perfect fit for `filter` context — faster execution and full filter caching benefits.
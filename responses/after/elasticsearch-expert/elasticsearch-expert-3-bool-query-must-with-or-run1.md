<!-- after / elasticsearch-expert / elasticsearch-expert-3-bool-query-must-with-or / run 1 -->

**Duration**: 34.2s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the correct Elasticsearch DSL query:

```json
GET /test/object/_search
{
  "from": 0,
  "size": 20,
  "sort": { "_score": "desc" },
  "query": {
    "bool": {
      "must": [
        {
          "bool": {
            "should": [
              {
                "bool": {
                  "must": [
                    { "match": { "name": "foo" } },
                    { "match": { "name": "bar" } }
                  ]
                }
              },
              {
                "bool": {
                  "must": [
                    { "match": { "info": "foo" } },
                    { "match": { "info": "bar" } }
                  ]
                }
              }
            ],
            "minimum_should_match": 1
          }
        }
      ],
      "filter": [
        { "term": { "state": 1 } }
      ],
      "should": [
        { "term": { "has_image": { "value": 1, "boost": 100 } } },
        { "term": { "has_image": 0 } }
      ]
    }
  }
}
```

---

**Why each piece is designed this way:**

1. **Nested `bool` → `should` for the OR** — The `(name:(+foo +bar) OR info:(+foo +bar))` clause is expressed as an outer `bool.must` wrapping an inner `bool.should`. The inner `should` has `minimum_should_match: 1`, meaning *at least one* of the two branches must match. Each branch is itself a `bool.must` with both terms, reproducing the `+foo +bar` (AND) semantics per field.

2. **`filter` for `state = 1`** — The state condition is a hard filter with no scoring contribution, so it belongs in `filter` context (not `must`). This also enables filter caching for better performance.

3. **`should` with both `has_image` values for the boost** — Both `has_image: 1` (boosted ×100) and `has_image: 0` (no boost) appear in the top-level `should`. Since there is no `minimum_should_match` set at this level, documents without an image still appear in results — they just don't receive the boost. This faithfully reproduces `(has_image:(0) OR has_image:(1)^100)`.

4. **`term` vs `match`** — `state` and `has_image` are treated as exact numeric/keyword fields, so `term` is correct. If they are analyzed text fields in your mapping, switch those back to `match`.
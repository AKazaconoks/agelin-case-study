<!-- after / elasticsearch-expert / elasticsearch-expert-3-bool-query-must-with-or / run 2 -->

**Duration**: 36.7s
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
      "filter": [
        { "term": { "state": 1 } }
      ],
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
        },
        {
          "term": {
            "has_image": {
              "value": 1,
              "boost": 100
            }
          }
        }
      ],
      "minimum_should_match": 1
    }
  }
}
```

**Key design decisions:**

1. **OR of ANDs via nested `bool`** — Two inner `bool.must` clauses (one for `name`, one for `info`) are placed inside the outer `bool.should`. Each inner `must` enforces AND within its field; the outer `should` creates the OR between the two fields. This is the standard pattern for expressing `(A AND B) OR (C AND D)` in ES.

2. **`state=1` as a `filter`** — Moved to the `filter` clause instead of `must`. Functionally identical for inclusion/exclusion, but `filter` skips scoring and is cached, making it more efficient for exact-value conditions.

3. **`has_image` boost** — The `term` query for `has_image: 1` with `boost: 100` goes into `should`. Documents with `has_image=0` are not excluded (matching the original `has_image:(0) OR has_image:(1)^100`), they just don't receive the boost.

4. **`minimum_should_match: 1`** — Ensures at least one of the three `should` clauses matches. Without this, adding the `filter` clause would make the `should` clauses purely optional, and you could get results that match `state=1` but neither `name` nor `info` conditions.

> **Note:** Use `match` if `name`/`info` are `text` fields (analyzed). If they are `keyword` fields, switch the inner clauses to `term` queries instead.
<!-- after / elasticsearch-expert / elasticsearch-expert-3-bool-query-must-with-or / run 3 -->

**Duration**: 29.9s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the complete Elasticsearch DSL translation of your Lucene query:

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
            ]
          }
        }
      ],
      "filter": [
        { "term": { "state": 1 } }
      ],
      "should": [
        { "term": { "has_image": { "value": 1, "boost": 100 } } }
      ]
    }
  }
}
```

**Key design choices:**

1. **OR between two AND groups** — The outer `must` wraps a nested `bool` whose `should` contains the two branches. Each branch is its own `bool/must` pair, so `(name:foo AND name:bar) OR (info:foo AND info:bar)` is faithfully represented. This is the canonical ES pattern for expressing OR-of-ANDs.

2. **`filter` for `state`** — The `state: 1` condition is a binary predicate with no relevance contribution. Placing it in `filter` (instead of `must`) skips scoring for that clause and makes it eligible for the filter cache, which speeds up repeated queries significantly.

3. **`should` with `boost` for image** — The `has_image: 1` clause goes in the top-level `should` with `boost: 100`. Documents matching it get a large score bump, but it isn't required — exactly mirroring the Lucene `^100` boost syntax. `has_image: 0` doesn't need to be listed; documents without a match simply receive no boost.

4. **`term` vs `match`** — `term` is used for exact numeric/keyword fields (`state`, `has_image`). `match` is used for the analyzed text fields (`name`, `info`) so that standard tokenization and stemming applies.
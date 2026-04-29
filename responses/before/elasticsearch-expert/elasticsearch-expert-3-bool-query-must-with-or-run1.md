<!-- before / elasticsearch-expert / elasticsearch-expert-3-bool-query-must-with-or / run 1 -->

**Duration**: 48.5s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the full answer from the Elasticsearch expert:

---

## Correct Elasticsearch Query

The key insight is that you need **nested bool queries** to express `(name:(+foo +bar) OR info:(+foo +bar))`. The inner `must` clauses enforce AND within a field; the outer `should` enforces OR between fields:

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
        { "term": { "state": 1 } },
        {
          "bool": {
            "should": [
              { "term": { "has_image": 0 } },
              { "term": { "has_image": 1 } }
            ],
            "minimum_should_match": 1
          }
        }
      ],
      "should": [
        {
          "constant_score": {
            "filter": { "term": { "has_image": 1 } },
            "boost": 100
          }
        }
      ]
    }
  }
}
```

### Alternative: `multi_match` with `cross_fields`

If you want both `foo` AND `bar` to appear across either `name` or `info` (rather than both within the same field), `multi_match` with `cross_fields` is cleaner:

```json
{
  "query": {
    "bool": {
      "must": [
        {
          "multi_match": {
            "query": "foo bar",
            "fields": ["name", "info"],
            "operator": "and",
            "type": "cross_fields"
          }
        }
      ],
      "filter": [
        { "term": { "state": 1 } },
        { "terms": { "has_image": [0, 1] } }
      ],
      "should": [
        {
          "constant_score": {
            "filter": { "term": { "has_image": 1 } },
            "boost": 100
          }
        }
      ]
    }
  }
}
```

---

## Key Concepts

| Solr concept | Elasticsearch equivalent |
|---|---|
| `+term` (required) | `must` clause in bool |
| `OR` between groups | `should` + `minimum_should_match: 1` |
| `field^100` (boost) | `should` + `boost: 100` (or `constant_score`) |
| Exact filter (`state:1`) | `filter` clause (no scoring, cached) |

**Three important differences from Solr:**
1. **`filter` context** — exact-match conditions like `state=1` belong in `filter`, not `must`. They are cached and don't affect scores.
2. **Boosting** — Solr's `^100` is multiplicative. Use `constant_score` with a boost in Elasticsearch for predictable, additive boosting behavior.
3. **Field analysis** — `match` queries are analyzed (good for text); `term` queries are not (good for numbers/keywords like `state` and `has_image`). Make sure your mappings reflect this.
<!-- before / elasticsearch-expert / elasticsearch-expert-3-bool-query-must-with-or / run 2 -->

**Duration**: 41.3s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the elasticsearch-expert's answer:

---

## Analysis of the Original Lucene Query

```
(( 
    name:(+foo +bar) 
    OR info:(+foo +bar) 
)) AND state:(1) AND (has_image:(0) OR has_image:(1)^100)
```

This breaks down into:
1. **OR condition**: `(foo AND bar in name) OR (foo AND bar in info)`
2. **AND condition**: `state = 1`
3. **OR condition with boosting**: `has_image = 0 OR has_image = 1 (boosted)`

---

## Correct Elasticsearch Translation

```json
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
        { "term": { "has_image": 0 } },
        { "term": { "has_image": { "value": 1, "boost": 100 } } }
      ],
      "minimum_should_match": 1
    }
  }
}
```

---

## Mapping Explanation

### 1. The main OR condition
**Lucene**: `name:(+foo +bar) OR info:(+foo +bar)`

This becomes a **nested `bool` query inside `must`**, using `should` with `minimum_should_match: 1`:
- Each side of the OR is its own `bool` query
- The AND requirements (`+foo +bar`) inside each side become inner `must` clauses

The trick here is that you **cannot express OR directly in `must`** — you have to nest a `bool/should` query *inside* the `must` clause.

### 2. The state filter
**Lucene**: `AND state:(1)`

This becomes a **`filter` clause** with a `term` query. `filter` is preferred over `must` for exact matches because it:
- Does not affect scoring
- Is cached by Elasticsearch for performance

### 3. The image boost
**Lucene**: `AND (has_image:(0) OR has_image:(1)^100)`

This becomes a top-level `should` clause with `minimum_should_match: 1` to enforce that at least one must match, with `boost: 100` applied to the preferred value.

---

## Key Concepts

| Lucene | Elasticsearch |
|---|---|
| `+term` (must) | `must` clause |
| `term OR term` | `should` with `minimum_should_match: 1` |
| `AND` filter (no scoring) | `filter` clause |
| `term^100` (boost) | `"boost": 100` on the clause |
| Nested AND inside OR | Nested `bool` inside `should` |

---

## Alternative: `multi_match` shorthand

If the intent is simply "both words must appear in *either* field", `multi_match` with `operator: and` is cleaner:

```json
{
  "query": {
    "bool": {
      "must": [
        {
          "multi_match": {
            "query": "foo bar",
            "fields": ["name", "info"],
            "operator": "and"
          }
        }
      ],
      "filter": [
        { "term": { "state": 1 } }
      ],
      "should": [
        { "term": { "has_image": 0 } },
        { "term": { "has_image": { "value": 1, "boost": 100 } } }
      ],
      "minimum_should_match": 1
    }
  }
}
```

> **Note**: `multi_match` with `operator: and` matches documents where both terms appear across *any combination* of the listed fields (e.g., "foo" in `name` and "bar" in `info` would match). If you strictly need both terms in the *same* field, use the nested `bool/should` version above.
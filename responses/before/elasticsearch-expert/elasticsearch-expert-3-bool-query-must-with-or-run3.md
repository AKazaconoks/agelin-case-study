<!-- before / elasticsearch-expert / elasticsearch-expert-3-bool-query-must-with-or / run 3 -->

**Duration**: 43.3s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the elasticsearch-expert agent's answer:

---

## Translating Your Lucene Query to Elasticsearch

The key insight you're missing is that **OR logic inside a `must` clause requires a nested `bool` query with `should` + `minimum_should_match: 1`**.

### Full Correct Query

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
        },
        {
          "term": { "state": 1 }
        }
      ],
      "should": [
        {
          "term": { "has_image": { "value": 1, "boost": 100 } }
        },
        {
          "term": { "has_image": 0 }
        }
      ]
    }
  }
}
```

### How Each Part Maps to Your Lucene Query

| Lucene | Elasticsearch |
|--------|--------------|
| `name:(+foo +bar) OR info:(+foo +bar)` | Nested `bool` → `should` with `minimum_should_match: 1`, each side being a `bool.must` |
| `AND state:(1)` | Top-level `must` → `term: { state: 1 }` |
| `has_image:(0) OR has_image:(1)^100` | Top-level `should` with boost on the `has_image: 1` branch |

### Key Concepts

1. **Nested `bool` for OR-of-ANDs**: Each branch of the OR becomes a `bool.must` inside a `should` list. `minimum_should_match: 1` enforces that at least one branch must match — giving you true OR semantics.
2. **`state` filter in top-level `must`**: This is mandatory, so it belongs in `must` alongside the OR group.
3. **`has_image` boosting in top-level `should`**: Since this is optional-but-boost (documents with `has_image: 0` are still valid), it lives in `should` — not `must`. The `boost: 100` on the `has_image: 1` term causes those documents to rank significantly higher.

### Simpler Alternative with `multi_match`

If both fields should be searched together (rather than requiring both terms in the *same* field), you can simplify with `multi_match`:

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
        },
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

> **Note:** `multi_match` with `operator: "and"` requires both terms to appear across *any* of the listed fields combined, whereas the nested `bool` approach requires both terms to appear within the *same* field. Use the nested approach if your original Lucene semantics are per-field.
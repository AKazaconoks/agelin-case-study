<!-- after / elasticsearch-expert / elasticsearch-expert-2-return-only-certain-fields / run 2 -->

**Duration**: 29.5s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Yes — Elasticsearch gives you several ways to fetch only the fields you need:

---

## 1. Source Filtering (`_source`) — most common

```json
POST my_index/_search
{
  "_source": ["title", "author", "price"],
  "query": { "match_all": {} }
}
```

You can use includes/excludes and wildcards:

```json
POST my_index/_search
{
  "_source": {
    "includes": ["user.*", "product.name"],
    "excludes": ["internal_*"]
  },
  "query": { "match_all": {} }
}
```

Or disable `_source` entirely with `"_source": false`.

---

## 2. Stored Fields

For fields explicitly mapped with `"store": true`:

```json
POST my_index/_search
{
  "_source": false,
  "stored_fields": ["title", "category"],
  "query": { "match_all": {} }
}
```

---

## 3. Doc Values Fields

Efficient for keyword, numeric, and date fields:

```json
POST my_index/_search
{
  "_source": false,
  "docvalue_fields": [
    "price",
    "category.keyword",
    { "field": "created_at", "format": "yyyy-MM-dd" }
  ],
  "query": { "match_all": {} }
}
```

---

## 4. Script Fields

Calculate fields dynamically at query time:

```json
POST my_index/_search
{
  "_source": ["title"],
  "script_fields": {
    "discounted_price": {
      "script": { "source": "doc['price'].value * 0.9" }
    }
  },
  "query": { "match_all": {} }
}
```

---

## 5. Runtime Fields (ES 7.11+)

Define computed fields without reindexing:

```json
POST my_index/_search
{
  "runtime_mappings": {
    "price_category": {
      "type": "keyword",
      "script": {
        "source": "if (doc['price'].value > 100) emit('expensive'); else emit('affordable');"
      }
    }
  },
  "fields": ["price_category"],
  "query": { "match_all": {} }
}
```

---

## When to use which

| Approach | Best for |
|---|---|
| `_source` filtering | Most cases — simple, fast, no mapping changes needed |
| Stored fields | Fields not in `_source`; requires `"store": true` in mapping |
| Doc values | Aggregatable fields (keyword, numeric, dates) |
| Script fields | Dynamic calculations (adds query-time overhead) |
| Runtime fields | Flexible computed fields without reindexing |

**Recommendation:** Start with `_source` filtering — it trims the JSON response with minimal overhead and requires no mapping changes.
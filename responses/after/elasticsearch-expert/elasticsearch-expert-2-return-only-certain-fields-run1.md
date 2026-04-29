<!-- after / elasticsearch-expert / elasticsearch-expert-2-return-only-certain-fields / run 1 -->

**Duration**: 32.6s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here's the answer from the Elasticsearch expert:

---

Yes, Elasticsearch provides several ways to control which fields are returned instead of the full document.

## Source Filtering (Most Common)

**Return specific fields:**
```json
POST my_index/_search
{
  "_source": ["title", "price", "category"],
  "query": { "match_all": {} }
}
```

**Include/exclude with wildcards:**
```json
POST my_index/_search
{
  "_source": {
    "includes": ["product.*", "meta.created"],
    "excludes": ["*.internal", "debug_info"]
  },
  "query": { "match_all": {} }
}
```

**Suppress `_source` entirely:**
```json
POST my_index/_search
{
  "_source": false,
  "query": { "match_all": {} }
}
```

---

## Stored Fields (Legacy / Performance-Specific)

Requires opting in at mapping time:
```json
PUT my_index
{
  "mappings": {
    "properties": {
      "title": { "type": "text",  "store": true },
      "price": { "type": "float", "store": true }
    }
  }
}
```

Then fetch only those fields:
```json
POST my_index/_search
{
  "_source": false,
  "stored_fields": ["title", "price"],
  "query": { "match_all": {} }
}
```

---

## Doc Values Fields (Keyword / Numeric Fields)

```json
POST my_index/_search
{
  "_source": false,
  "docvalue_fields": ["timestamp", "category.keyword"],
  "query": { "match_all": {} }
}
```

---

## Which to Use?

| Approach | When to Use |
|---|---|
| `_source` filtering | **Default choice** — flexible, no mapping changes needed |
| `stored_fields` | Fetching a few fields from very large documents (reduces I/O) |
| `docvalue_fields` | Efficiently reading keyword/numeric fields used in sorting/aggregations |

**`_source` filtering handles 95% of use cases.** Only reach for `stored_fields` if you're dealing with very large documents and need to minimize fetch-phase I/O, since it requires extra disk space and upfront mapping configuration.
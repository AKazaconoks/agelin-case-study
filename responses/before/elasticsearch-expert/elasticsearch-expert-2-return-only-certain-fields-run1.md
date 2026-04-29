<!-- before / elasticsearch-expert / elasticsearch-expert-2-return-only-certain-fields / run 1 -->

**Duration**: 29.7s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Yes! Elasticsearch provides several ways to return only specific fields instead of the full document:

---

## 1. Source Filtering (`_source`) — Most Common

**Include specific fields:**
```json
GET /my_index/_search
{
  "_source": ["field1", "field2", "nested.field"],
  "query": { "match_all": {} }
}
```

**Exclude specific fields:**
```json
GET /my_index/_search
{
  "_source": { "excludes": ["large_field", "sensitive_data"] },
  "query": { "match_all": {} }
}
```

**Wildcard patterns (include + exclude):**
```json
GET /my_index/_search
{
  "_source": {
    "includes": ["user.*", "metadata.*"],
    "excludes": ["*.password"]
  },
  "query": { "match_all": {} }
}
```

---

## 2. Fields API (Elasticsearch 7.10+) — Recommended for newer versions

```json
GET /my_index/_search
{
  "fields": ["field1", "field2"],
  "_source": false,
  "query": { "match_all": {} }
}
```

---

## 3. Doc Values Fields

For non-`text` fields (keywords, dates, numerics), you can use `docvalue_fields`:

```json
GET /my_index/_search
{
  "_source": false,
  "docvalue_fields": ["date_field", "keyword_field"],
  "query": { "match_all": {} }
}
```

---

## 4. Stored Fields

If fields are mapped with `"store": true`, you can retrieve only those:

```json
GET /my_index/_search
{
  "_source": false,
  "stored_fields": ["field1", "field2"],
  "query": { "match_all": {} }
}
```

---

## Summary

| Approach | Best For |
|---|---|
| `_source` filtering | Most use cases — simple and flexible |
| `fields` API | Elasticsearch 7.10+ — most flexible overall |
| `docvalue_fields` | Aggregation-heavy workloads, numeric/keyword/date fields |
| `stored_fields` | Fields explicitly mapped with `store: true` |

For most situations, **`_source` filtering** is the simplest and most effective approach. If you're on Elasticsearch 7.10+, the **`fields` API** is the modern recommended way.
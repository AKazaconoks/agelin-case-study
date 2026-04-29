<!-- before / elasticsearch-expert / elasticsearch-expert-2-return-only-certain-fields / run 3 -->

**Duration**: 24.7s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Yes, Elasticsearch gives you several ways to retrieve only specific fields. Here's a summary of the options:

---

## 1. `_source` Filtering (Recommended)

The simplest approach — specify which fields to include directly in your query:

```json
GET /my_index/_search
{
  "_source": ["field1", "field2"],
  "query": { "match_all": {} }
}
```

You can also use wildcards and combine includes/excludes:

```json
GET /my_index/_search
{
  "_source": {
    "includes": ["user.*", "title"],
    "excludes": ["user.password"]
  },
  "query": { "match_all": {} }
}
```

Set `"_source": false` to suppress the source entirely.

---

## 2. `fields` Parameter (Elasticsearch 7.10+)

```json
GET /my_index/_search
{
  "_source": false,
  "fields": ["field1", "field2"],
  "query": { "match_all": {} }
}
```

---

## 3. Stored Fields

Requires `"store": true` in your mapping first, then:

```json
GET /my_index/_search
{
  "_source": false,
  "stored_fields": ["field1", "field2"],
  "query": { "match_all": {} }
}
```

---

**Bottom line:** Use `_source` filtering for most cases — it requires no mapping changes, supports wildcards, and is efficient since it works directly with the stored document.
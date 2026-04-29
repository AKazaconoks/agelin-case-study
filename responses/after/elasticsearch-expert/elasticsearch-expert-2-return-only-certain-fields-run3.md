<!-- after / elasticsearch-expert / elasticsearch-expert-2-return-only-certain-fields / run 3 -->

**Duration**: 34.8s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the answer from the Elasticsearch expert:

---

Yes, Elasticsearch provides several ways to control which fields are returned instead of the full document.

## 1. Source Filtering (`_source`)

The most common approach — filters the original JSON after retrieval, no mapping changes needed:

```json
POST my_index/_search
{
  "_source": ["title", "price", "category"],
  "query": { "match_all": {} }
}
```

You can also use includes/excludes with wildcard patterns:

```json
POST my_index/_search
{
  "_source": {
    "includes": ["product.*", "meta.created_at"],
    "excludes": ["product.internal_notes", "*.password"]
  },
  "query": { "match_all": {} }
}
```

Or disable source entirely with `"_source": false`.

## 2. Fields API (ES 7.10+)

Retrieves from doc values — supports formatting and works without mapping changes:

```json
POST my_index/_search
{
  "_source": false,
  "fields": [
    "title",
    { "field": "created_at", "format": "yyyy-MM-dd" }
  ],
  "query": { "match_all": {} }
}
```

## 3. Stored Fields

Requires `"store": true` in the mapping, but retrieves from separate storage — can be faster for small subsets on large documents:

```json
POST my_index/_search
{
  "_source": false,
  "stored_fields": ["title", "price"],
  "query": { "match_all": {} }
}
```

---

**Which to use:**
- **`_source` filtering** — best default choice; simple, no mapping changes required.
- **Fields API** — good when you need formatted values (dates, numbers) without client-side processing.
- **Stored fields** — only worth it if you explicitly set `"store": true` in your mapping and need to optimize I/O on very large documents.
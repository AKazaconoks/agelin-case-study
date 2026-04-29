<!-- before / elasticsearch-expert / elasticsearch-expert-2-return-only-certain-fields / run 2 -->

**Duration**: 31.0s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here's the Elasticsearch expert's answer:

---

Yes, Elasticsearch provides several ways to return only specific fields instead of the entire document. This is called **source filtering** and can significantly improve performance and reduce network traffic.

## 1. Source Filtering with `_source`

The most common approach:

```json
GET /your_index/_search
{
  "_source": ["field1", "field2", "nested.field"],
  "query": { "match_all": {} }
}
```

You can also use **wildcards**, or combine **includes/excludes**:

```json
GET /your_index/_search
{
  "_source": {
    "includes": ["user.*", "title"],
    "excludes": ["user.password"]
  },
  "query": { "match_all": {} }
}
```

## 2. Fields API (Elasticsearch 7.10+)

The modern, recommended approach — handles both stored and doc values automatically:

```json
GET /your_index/_search
{
  "_source": false,
  "fields": ["title", "price", "tags.*"],
  "query": { "match_all": {} }
}
```

## 3. Doc Values Fields

For numeric, date, and keyword fields (efficient for analytics):

```json
GET /your_index/_search
{
  "_source": false,
  "docvalue_fields": ["price", "timestamp"],
  "query": { "match_all": {} }
}
```

## 4. Stored Fields

For fields explicitly mapped with `"store": true`:

```json
GET /your_index/_search
{
  "_source": false,
  "stored_fields": ["title", "timestamp"],
  "query": { "match_all": {} }
}
```

---

**Which to use?**
- **`_source` filtering** — simplest, works for any field, good general-purpose choice
- **`fields` API** — best balance of flexibility and performance on Elasticsearch 7.10+
- **`docvalue_fields`** — most efficient for numeric/date/keyword fields in aggregations
- **`stored_fields`** — requires upfront mapping configuration with `"store": true`
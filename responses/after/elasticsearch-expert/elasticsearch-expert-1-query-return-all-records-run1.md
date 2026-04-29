<!-- after / elasticsearch-expert / elasticsearch-expert-1-query-return-all-records / run 1 -->

**Duration**: 22.5s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here's the answer from the Elasticsearch expert:

---

The syntax in your URL is invalid. The correct approaches are:

**1. Simplest URL-only (no body needed):**
```
GET http://localhost:9200/foo/_search?pretty=true&q=*:*
```
`q=*:*` is the query-string equivalent of "match all".

**2. Recommended: JSON body with `match_all`:**
```json
GET http://localhost:9200/foo/_search?pretty=true

{
  "query": {
    "match_all": {}
  }
}
```

**3. Raise the result limit (default is only 10 hits):**
```json
POST foo/_search
{
  "size": 1000,
  "query": {
    "match_all": {}
  }
}
```

**Key points:**
- Your original URL used `'matchAll':{''}` — neither valid JSON nor a real Elasticsearch query.
- Both `GET` and `POST` work with `_search`; use `POST` when sending a JSON body.
- Default `size` is **10 documents**; max per request is **10,000**.
- For very large indices, use the `scroll` API or `search_after` for pagination instead of a huge `size`.
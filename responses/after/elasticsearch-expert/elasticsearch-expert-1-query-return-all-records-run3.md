<!-- after / elasticsearch-expert / elasticsearch-expert-1-query-return-all-records / run 3 -->

**Duration**: 22.0s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the answer from the Elasticsearch expert:

---

**Why your URL doesn't work:**
- `{'matchAll':{''}}` has incorrect syntax — it should be `"match_all": {}`
- The `q` parameter expects simple query string syntax, not JSON
- URL-encoding JSON in query parameters is error-prone

---

**Option 1: cURL with request body (recommended)**

```bash
curl -X GET "localhost:9200/foo/_search?pretty" -H 'Content-Type: application/json' -d'
{
  "query": {
    "match_all": {}
  }
}'
```

**Option 2: Simplest URL — no query needed at all**

```
http://localhost:9200/foo/_search?pretty
```

Elasticsearch returns all documents by default when no query is specified.

**Option 3: URL with query string syntax**

```
http://localhost:9200/foo/_search?pretty&q=*:*
```

---

**Key points:**
- The correct field name is `match_all` (snake_case), not `matchAll`
- Default result size is **10** (not all docs) — controlled by the `size` parameter (max `index.max_result_window`, default 10,000)
- For datasets larger than 10,000 docs, use the **scroll API** or **`search_after`** pagination

The simplest working URL for your testing needs is just:

```
http://localhost:9200/foo/_search?pretty
```
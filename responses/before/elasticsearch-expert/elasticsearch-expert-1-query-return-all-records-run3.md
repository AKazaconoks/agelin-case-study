<!-- before / elasticsearch-expert / elasticsearch-expert-1-query-return-all-records / run 3 -->

**Duration**: 29.7s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here's the answer from the Elasticsearch expert:

---

The URL you're using has incorrect syntax. Here are the correct approaches:

## 1. Simple Query String (GET)

```
http://localhost:9200/foo/_search?q=*:*&pretty=true
```

Or even simpler:

```
http://localhost:9200/foo/_search?q=*&pretty=true
```

## 2. Request Body (Recommended)

```bash
curl -X GET "localhost:9200/foo/_search?pretty" -H 'Content-Type: application/json' -d'
{
  "query": {
    "match_all": {}
  }
}
'
```

## Key Caveats

**Default 10-result limit** — Elasticsearch only returns 10 docs by default. Use `size` to increase it:

```
http://localhost:9200/foo/_search?q=*&size=1000&pretty=true
```

Or in the request body:
```json
{
  "query": { "match_all": {} },
  "size": 1000
}
```

**Hard limit of 10,000** — For datasets larger than that, use the [Scroll API](https://www.elastic.co/guide/en/elasticsearch/reference/current/scroll-api.html) or `search_after` for pagination.

**Get just the count:**
```
curl "localhost:9200/foo/_count?q=*"
```

The core problem with your original URL was the malformed `{'matchAll':{''}}` syntax — Elasticsearch doesn't accept that format. Use `q=*` for simple cases, or proper JSON in the request body for full control.
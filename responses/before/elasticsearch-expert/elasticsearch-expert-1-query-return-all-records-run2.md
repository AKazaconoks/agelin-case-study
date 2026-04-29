<!-- before / elasticsearch-expert / elasticsearch-expert-1-query-return-all-records / run 2 -->

**Duration**: 29.8s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here's the answer from the Elasticsearch expert:

---

The URL you provided has syntax issues. Here are the correct approaches:

## Simple URL Approach

```
http://localhost:9200/foo/_search?pretty=true
```

Elasticsearch defaults to a match-all query when no query is specified. Alternatively:

```
http://localhost:9200/foo/_search?pretty=true&q=*:*
```

## Request Body Approach (Recommended)

```bash
curl -X GET "localhost:9200/foo/_search?pretty" -H 'Content-Type: application/json' -d'
{
  "query": {
    "match_all": {}
  }
}'
```

## Important Caveats

1. **Default limit is 10 results.** Add `size` to get more:
   ```
   http://localhost:9200/foo/_search?pretty=true&size=1000
   ```

2. **Hard cap at 10,000** (controlled by `index.max_result_window`). For larger datasets, use the Scroll API:
   ```bash
   # Step 1: Initial scroll request
   curl -X GET "localhost:9200/foo/_search?scroll=1m&pretty" -H 'Content-Type: application/json' -d'
   {
     "size": 1000,
     "query": { "match_all": {} }
   }'

   # Step 2: Continue with the returned scroll_id
   curl -X GET "localhost:9200/_search/scroll" -H 'Content-Type: application/json' -d'
   {
     "scroll": "1m",
     "scroll_id": "your_scroll_id_here"
   }'
   ```

**For your small test database**, this is all you need:

```
http://localhost:9200/foo/_search?pretty=true&size=10000
```
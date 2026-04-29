<!-- after / elasticsearch-expert / elasticsearch-expert-5-aggregation-show-all-buckets / run 2 -->

**Duration**: 34.8s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
## Why Only 10 Buckets Are Returned

The `terms` aggregation has a default `size` of **10**, which limits how many buckets come back. Even though you have 145 unique values, Elasticsearch only returns the top 10 by document count.

## Fix: Set `size` on the Terms Aggregation

In **ES 1.x**, setting `"size": 0` on a terms aggregation means *"return all buckets"*:

```json
{
  "size": 0,
  "aggregations": {
    "bairro_count": {
      "terms": {
        "field": "bairro.raw",
        "size": 0
      }
    }
  }
}
```

> **Note:** The outer `"size": 0` controls hits returned. The inner `"size": 0` on the terms agg is the ES 1.x trick to return all buckets. This semantic changed in later versions — in ES 2.x+ you must provide an explicit positive integer.

If you know the exact cardinality, you can also just set it explicitly: `"size": 145`.

## Accuracy Trade-offs: `shard_size`

Terms aggregation works by having each shard return its local top-N terms, then merging at the coordinating node. Low-frequency terms may be missed if they don't rank in a shard's local top-N. To improve accuracy:

```json
{
  "size": 0,
  "aggregations": {
    "bairro_count": {
      "terms": {
        "field": "bairro.raw",
        "size": 0,
        "shard_size": 0
      }
    }
  }
}
```

Setting `shard_size: 0` in ES 1.x makes each shard consider *all* its terms before merging — at the cost of more memory and network overhead. For 145 terms this is perfectly fine.

Check `doc_count_error_upper_bound` in the response: if it's `0`, your counts are exact.

## Pagination of Buckets

**True bucket pagination is not possible with `terms` aggregation** — there is no offset/cursor mechanism, and bucket order is non-deterministic across requests due to shard-level sampling.

The modern solution (ES 6.5+) is the [`composite` aggregation](https://www.elastic.co/guide/en/elasticsearch/reference/current/search-aggregations-bucket-composite-aggregation.html), which supports paginating through all buckets with an `after_key`. This is not available in your 1.1.0 version, but for 145 terms, simply setting `size: 0` on the terms agg is the right call.
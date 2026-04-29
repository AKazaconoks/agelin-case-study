<!-- before / elasticsearch-expert / elasticsearch-expert-5-aggregation-show-all-buckets / run 2 -->

**Duration**: 40.9s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the answer from the Elasticsearch expert:

---

## Why Only 10 Buckets Are Returned

By default, the `terms` aggregation returns only the **top 10 buckets** by document count. This is a performance optimization to limit memory usage and network overhead on high-cardinality fields.

---

## Solution: Set the `size` Parameter on the Aggregation

```json
{
   "size": 0,
   "aggregations": {
      "bairro_count": {
         "terms": {
            "field": "bairro.raw",
            "size": 200
         }
      }
   }
}
```

Set `size` to a value equal to or greater than your number of unique terms (145 in your case). Using a round number like 200 gives you a safe margin.

---

## Important: Accuracy and `shard_size`

In a multi-shard setup, each shard independently computes its top N terms before the coordinating node merges them. Terms that don't rank in a shard's top N get dropped — leading to **inaccurate counts** for lower-frequency terms.

To mitigate this, use `shard_size` (how many buckets each shard returns before merging). A good rule of thumb: `shard_size = size * 1.5 + 10`.

```json
{
   "size": 0,
   "aggregations": {
      "bairro_count": {
         "terms": {
            "field": "bairro.raw",
            "size": 200,
            "shard_size": 400
         }
      }
   }
}
```

---

## Is Pagination Possible?

**No** — `terms` aggregations do not support `from`/`size` pagination like search results. Each request is independent.

For Elasticsearch 6.1+, the **`composite` aggregation** supports true cursor-based pagination over buckets. Since you're on 1.1.0, that isn't available to you — but simply setting `size` large enough to cover all your terms is the right approach for your use case.
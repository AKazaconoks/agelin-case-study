<!-- before / elasticsearch-expert / elasticsearch-expert-5-aggregation-show-all-buckets / run 3 -->

**Duration**: 34.2s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here's the answer from the Elasticsearch expert:

---

## Why Only 10 Buckets Are Returned

By default, Elasticsearch terms aggregations return only the **top 10 buckets** (by document count). This is controlled by the `size` parameter *inside* the terms aggregation — not the top-level `size` that controls document hits.

---

## Solution: Set `size` Inside the Terms Aggregation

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

Set it higher than your expected number of unique values (e.g., `200` when you have 145 keys) to be safe.

---

## Accuracy Caveats

Terms aggregations work per-shard: each shard returns its local top N terms, then the coordinating node merges them. This can cause **slightly inaccurate counts** for terms that are unevenly distributed across shards.

To improve accuracy, use the `shard_size` parameter (how many candidates each shard returns before merging):

```json
{
   "size": 0,
   "aggregations": {
      "bairro_count": {
         "terms": {
            "field": "bairro.raw",
            "size": 200,
            "shard_size": 500
         }
      }
   }
}
```

A higher `shard_size` relative to `size` gives more accurate results at the cost of more memory/network usage.

---

## Pagination of Buckets

**True bucket pagination is not supported in Elasticsearch 1.1.0.** You cannot use `from`/`size` or scroll with aggregations. The only practical option in your version is to set `size` large enough to retrieve all buckets at once. (Composite aggregations for true pagination were introduced in ES 6.1+.)

---

**TL;DR:** Add `"size": 200` (or any number ≥ your distinct key count) inside your `terms` block, and optionally set `"shard_size"` to a larger multiplier for accuracy.
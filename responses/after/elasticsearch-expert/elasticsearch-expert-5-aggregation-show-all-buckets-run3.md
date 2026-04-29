<!-- after / elasticsearch-expert / elasticsearch-expert-5-aggregation-show-all-buckets / run 3 -->

**Duration**: 28.6s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the answer from the Elasticsearch expert:

---

## The Fix: Set `size` Inside the `terms` Aggregation

The default `size` for a `terms` aggregation is **10**, which is why you only see 10 buckets. Add `"size"` inside the `terms` block to get all 145:

```json
{
  "size": 0,
  "aggregations": {
    "bairro_count": {
      "terms": {
        "field": "bairro.raw",
        "size": 145
      }
    }
  }
}
```

---

## Why Only 10?

The outer `"size": 0` suppresses document hits — that's correct. But `terms` has its own independent `size` parameter that controls how many buckets to return, defaulting to 10. These are two separate settings.

---

## Accuracy Warning: `shard_size`

Because your index has 5 shards, Elasticsearch computes term counts **per shard**, takes the top N from each, then merges. A term that is globally significant might rank low on an individual shard and get dropped before the merge step.

To improve accuracy, set `shard_size` higher than `size`:

```json
{
  "size": 0,
  "aggregations": {
    "bairro_count": {
      "terms": {
        "field": "bairro.raw",
        "size": 145,
        "shard_size": 200
      }
    }
  }
}
```

The `doc_count_error_upper_bound` value in the response tells you how inaccurate the counts might be — if it's 0, your counts are exact.

---

## ES 1.1.0 Caveat

The `composite` aggregation (which allows true pagination of high-cardinality terms) was only introduced in ES 6.1. On ES 1.1.0, setting a high `size` value is your only option for getting all buckets at once.
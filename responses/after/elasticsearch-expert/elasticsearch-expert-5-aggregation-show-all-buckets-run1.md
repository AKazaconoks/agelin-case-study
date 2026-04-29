<!-- after / elasticsearch-expert / elasticsearch-expert-5-aggregation-show-all-buckets / run 1 -->

**Duration**: 34.3s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here's the answer from the Elasticsearch expert:

---

## The Fix: Add `size` Inside the `terms` Aggregation

The `terms` aggregation has its own `size` parameter (default: **10**) that is completely separate from the top-level query `size`. Set it to the number of buckets you want:

```json
POST imoveis/_search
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

## Why the Default is 10

- Terms aggregations are computed **per shard first**, then merged by the coordinator node.
- Returning many terms per shard increases memory usage and network overhead.
- 10 is a conservative safe default; you must explicitly raise it.

---

## Accuracy Caveat: `shard_size`

With multiple shards, low-frequency terms can get dropped before the merge step. If you need high accuracy on all 145 terms, also raise `shard_size` (how many terms each shard sends to the coordinator):

```json
"terms": {
  "field": "bairro.raw",
  "size": 145,
  "shard_size": 500
}
```

A good rule of thumb: `shard_size` = 1.5–2× your `size`.

---

## True Pagination for Very Large Cardinality (ES 6.5+)

For fields with millions of unique values, the **`composite` aggregation** supports cursor-based pagination via the `after` parameter — far more memory-efficient than a huge `size` value. This is not available in ES 1.1.0, but worth knowing for future upgrades.

---

**TL;DR:** Add `"size": 145` inside `terms`. If you don't know the cardinality upfront, set it to a safely large number (e.g., `10000`), but avoid excessively large values on high-traffic indices as it creates memory pressure.
<!-- before / elasticsearch-expert / elasticsearch-expert-5-aggregation-show-all-buckets / run 1 -->

**Duration**: 38.0s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here's the answer from the Elasticsearch expert:

---

## Why Only 10 Buckets Are Returned

Elasticsearch's `terms` aggregation defaults to returning only the **top 10 buckets**. This is controlled by an internal `size` parameter (separate from the top-level `size: 0`) and defaults to 10 for performance reasons.

---

## The Fix: Set `size` in the Aggregation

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

Set it to something safely above your expected number of unique values (200 covers your 145 with room to spare).

---

## Accuracy: The `shard_size` Parameter

This is a subtle but important caveat. Because each shard independently computes its own top-N terms before the coordinating node merges them, some terms can be undercounted or missed entirely. The `shard_size` parameter controls how many candidates each shard sends up — a larger value means higher accuracy at the cost of more memory:

```json
"terms": {
   "field": "bairro.raw",
   "size": 200,
   "shard_size": 400
}
```

**Rule of thumb:** set `shard_size` to at least `2 × size`.

---

## Pagination Over Buckets

In **Elasticsearch 1.1.0, there is no true bucket pagination** for `terms` aggregations. Your only option is to increase `size` to cover all expected values.

In **Elasticsearch 6.1+**, the `composite` aggregation supports proper pagination via an `after` cursor:

```json
"aggregations": {
   "bairro_pagination": {
      "composite": {
         "size": 50,
         "sources": [{ "bairro": { "terms": { "field": "bairro.raw" } } }]
      }
   }
}
```

Subsequent pages use the `after` key returned in the previous response.

---

## Performance Notes

For 145 buckets on a typical cluster, performance impact is negligible. The practical ceiling where you should start worrying is in the thousands. For your use case, the recommended query is simply:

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
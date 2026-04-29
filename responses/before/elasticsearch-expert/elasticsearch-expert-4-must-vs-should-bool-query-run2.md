<!-- before / elasticsearch-expert / elasticsearch-expert-4-must-vs-should-bool-query / run 2 -->

**Duration**: 41.9s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the expert answer to your Elasticsearch bool query question:

---

## `must` vs `should` in Elasticsearch Bool Queries

### 1. Key Difference

| Clause | Behavior | Scoring | Logic |
|--------|----------|---------|-------|
| `must` | Document **must** match — mandatory | Contributes to score | AND |
| `should` | Document **may** match — optional | Contributes to score | OR |
| `filter` | Document **must** match — mandatory | **No scoring** (cached, faster) | AND |
| `must_not` | Document **must not** match | No scoring | NOT |

**Important nuance on `should`:** When `should` is combined with `must` or `filter`, it becomes purely optional (only boosts score). When used *alone*, at least one `should` clause must match.

---

### 2. Yes — Use `must` for Required Terms

If you only want results containing specific terms, `must` is correct. Every condition in `must` is mandatory; documents not matching all of them are excluded entirely.

---

### 3. Fix Your Syntax — Use an Array

Your original query has two problems: it uses the deprecated `filtered` wrapper (removed in ES 5.x), and `must` needs an **array** of objects, not sibling keys. Sibling keys at the same JSON level silently overwrite each other.

**Corrected query:**

```json
{
  "query": {
    "bool": {
      "must": [
        { "term": { "type": 1 } },
        { "term": { "totals": 14 } },
        { "term": { "groupId": 3 } }
      ],
      "filter": [
        {
          "range": {
            "expires": {
              "gte": "now"
            }
          }
        }
      ]
    }
  }
}
```

---

### 4. Performance Tip — Prefer `filter` for Exact Matches

Since your `term` and `range` conditions don't need to influence relevance scoring, move them all into `filter` instead of `must`:

```json
{
  "query": {
    "bool": {
      "filter": [
        { "term": { "type": 1 } },
        { "term": { "totals": 14 } },
        { "term": { "groupId": 3 } },
        {
          "range": {
            "expires": { "gte": "now" }
          }
        }
      ]
    }
  }
}
```

This is **faster** because:
- `filter` results are cached by Elasticsearch
- No relevance score computation overhead
- Ideal for structured/exact-value filtering

---

### Summary

- Use **`must`** when conditions are mandatory AND you want them to affect the relevance score.
- Use **`filter`** when conditions are mandatory but scoring doesn't matter (better performance for exact matches and ranges).
- Use **`should`** for optional conditions or "at least one of these" semantics.
- Always pass multiple conditions as a **JSON array** to `must`/`should`/`filter`.
- The `filtered` query is gone since ES 5.x — use a top-level `bool` query instead.
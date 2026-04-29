<!-- after / elasticsearch-expert / elasticsearch-expert-4-must-vs-should-bool-query / run 1 -->

**Duration**: 30.2s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
## Bool Query Clauses Explained

**`must`**: All conditions must match. Documents that match contribute to the relevance score.

**`filter`**: All conditions must match. Documents are NOT scored (faster, cacheable). Use for exact matches, ranges, and binary criteria.

**`should`**: At least one condition should match (unless `minimum_should_match` is set). Matching conditions boost the relevance score.

**`must_not`**: Documents must NOT match these conditions. No scoring impact.

---

## Answer to Your Questions

**Yes, use `must` for "only return results that contain my terms"** — but consider `filter` instead for better performance when you don't need relevance scoring.

**Your query has two problems** — the deprecated `filtered` wrapper and `must` using an object with duplicate keys instead of an array.

---

## Corrected Query

```json
POST your_index/_search
{
  "query": {
    "bool": {
      "filter": [
        { "term": { "type": 1 } },
        { "term": { "totals": 14 } },
        { "term": { "groupId": 3 } },
        { "range": { "expires": { "gte": "now" } } }
      ]
    }
  }
}
```

**Key fixes:**
- Removed deprecated `filtered` wrapper — modern ES uses a top-level `bool` query
- Changed `must` → `filter` (exact matches and ranges don't need scoring)
- Made the clause an **array** `[{}, {}, {}]` — an object with duplicate `"term"` keys silently overwrites earlier entries

---

## When to Use `filter` vs `must`

| | `filter` | `must` |
|---|---|---|
| Documents must match | Yes | Yes |
| Contributes to `_score` | No | Yes |
| Results cached | Yes (faster) | No |
| Best for | `term`, `range`, exact logic | `match`, full-text search |

---

## Mixed Approach (if you add full-text search later)

```json
{
  "query": {
    "bool": {
      "must": [
        { "match": { "description": "search terms" } }
      ],
      "filter": [
        { "term": { "type": 1 } },
        { "term": { "totals": 14 } },
        { "term": { "groupId": 3 } },
        { "range": { "expires": { "gte": "now" } } }
      ]
    }
  }
}
```

This scores the `match` clause for relevance ranking while keeping the exact conditions unscored and cached.
<!-- after / csharp-expert / so-489258-linq-distinct-by-property / run 3 -->

**Duration**: 46.8s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here's the full answer from the C# expert:

---

There are several effective approaches to get distinct items from a `List<T>` based on specific properties.

## 1. `DistinctBy()` (.NET 6+) — Recommended

```csharp
var people = new List<Person>
{
    new() { Id = 1, Name = "Test1" },
    new() { Id = 1, Name = "Test1" },
    new() { Id = 2, Name = "Test2" }
};

// Single property
var distinctById = people.DistinctBy(p => p.Id).ToList();

// Multiple properties
var distinctByIdAndName = people.DistinctBy(p => new { p.Id, p.Name }).ToList();
```

Clean, built-in, readable. Requires .NET 6+.

---

## 2. Custom `IEqualityComparer<T>` — Universal

Works on all .NET versions. For maximum reusability, use a generic comparer:

```csharp
public class PropertyComparer<T, TKey> : IEqualityComparer<T>
{
    private readonly Func<T, TKey> _keySelector;

    public PropertyComparer(Func<T, TKey> keySelector) => _keySelector = keySelector;

    public bool Equals(T? x, T? y)
    {
        if (ReferenceEquals(x, y)) return true;
        if (x is null || y is null) return false;
        return EqualityComparer<TKey>.Default.Equals(_keySelector(x), _keySelector(y));
    }

    public int GetHashCode(T obj)
        => obj is null ? 0 : EqualityComparer<TKey>.Default.GetHashCode(_keySelector(obj)!);
}

// Usage
var distinctById = people.Distinct(new PropertyComparer<Person, int>(p => p.Id)).ToList();
```

---

## 3. `GroupBy().Select().First()` — No Dependencies

```csharp
var distinctById = people
    .GroupBy(p => p.Id)
    .Select(g => g.First())
    .ToList();
```

Works everywhere, very readable, and lets you add ordering logic inside the group (e.g. `g.OrderBy(...).First()`). Slightly less efficient than hash-based methods but rarely matters in practice.

---

## 4. Override `Equals` / `GetHashCode` — When Equality Is Intrinsic

```csharp
public class Person : IEquatable<Person>
{
    public int Id { get; set; }
    public string Name { get; set; }

    public bool Equals(Person? other) => other is not null && Id == other.Id;
    public override bool Equals(object? obj) => Equals(obj as Person);
    public override int GetHashCode() => Id.GetHashCode();
}

// Usage — no comparer needed
var distinctById = people.Distinct().ToList();
```

Cleanest call site, but it changes the type's fundamental equality semantics everywhere — only do this when "same Id = same Person" is universally true in your domain.

---

## Summary

| Approach | .NET version | Readability | Notes |
|---|---|---|---|
| `DistinctBy(p => p.Id)` | .NET 6+ | Best | Use this by default |
| `Distinct(new Comparer(...))` | All | Good | Best for older frameworks |
| `GroupBy().Select().First()` | All | Good | Easiest to add ordering |
| Override `Equals`/`GetHashCode` | All | Great at call site | Only if equality is domain-intrinsic |

All hash-based approaches are O(n); `GroupBy` is typically O(n log n) — the difference is negligible for most use cases.
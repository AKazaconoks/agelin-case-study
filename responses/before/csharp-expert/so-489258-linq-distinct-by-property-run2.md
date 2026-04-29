<!-- before / csharp-expert / so-489258-linq-distinct-by-property / run 2 -->

**Duration**: 50.3s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here's the comprehensive answer from the C# expert:

---

This is a great question about working with `Distinct` on complex objects in LINQ! There are several approaches available, covering modern to traditional methods.

## 1. Modern Approach: `DistinctBy` (.NET 6+)

The cleanest solution in modern C# — `DistinctBy` was introduced in .NET 6:

```csharp
// Distinct by single property
var distinctById = people.DistinctBy(p => p.Id).ToList();

// Distinct by multiple properties using anonymous type
var distinctByIdAndName = people.DistinctBy(p => new { p.Id, p.Name }).ToList();
```

This is the **recommended approach** for .NET 6+ as it's clean, readable, and performant.

---

## 2. Custom `IEqualityComparer<T>`

For older .NET versions or when you need more control:

```csharp
public class PersonByIdComparer : IEqualityComparer<Person>
{
    public bool Equals(Person x, Person y)
    {
        if (ReferenceEquals(x, y)) return true;
        if (x is null || y is null) return false;
        return x.Id == y.Id;
    }

    public int GetHashCode(Person obj)
    {
        return obj?.Id.GetHashCode() ?? 0;
    }
}

// Usage
var distinctPeople = people.Distinct(new PersonByIdComparer()).ToList();
```

For multiple properties, use `HashCode.Combine`:

```csharp
public int GetHashCode(Person obj)
{
    if (obj is null) return 0;
    return HashCode.Combine(obj.Id, obj.Name); // .NET Core 2.1+
}
```

---

## 3. `GroupBy` Workaround

Works on any .NET version:

```csharp
// Distinct by single property
var distinctById = people
    .GroupBy(p => p.Id)
    .Select(g => g.First())
    .ToList();

// Distinct by multiple properties
var distinctByIdAndName = people
    .GroupBy(p => new { p.Id, p.Name })
    .Select(g => g.First())
    .ToList();
```

---

## 4. Generic Reusable `DistinctBy` Extension (Pre-.NET 6 Backport)

```csharp
public class GenericEqualityComparer<T, TKey> : IEqualityComparer<T>
{
    private readonly Func<T, TKey> _keySelector;
    private readonly IEqualityComparer<TKey> _keyComparer;

    public GenericEqualityComparer(Func<T, TKey> keySelector, IEqualityComparer<TKey> keyComparer = null)
    {
        _keySelector = keySelector ?? throw new ArgumentNullException(nameof(keySelector));
        _keyComparer = keyComparer ?? EqualityComparer<TKey>.Default;
    }

    public bool Equals(T x, T y)
    {
        if (ReferenceEquals(x, y)) return true;
        if (x is null || y is null) return false;
        return _keyComparer.Equals(_keySelector(x), _keySelector(y));
    }

    public int GetHashCode(T obj) =>
        obj is null ? 0 : _keyComparer.GetHashCode(_keySelector(obj));
}

public static class LinqExtensions
{
    public static IEnumerable<T> DistinctBy<T, TKey>(
        this IEnumerable<T> source,
        Func<T, TKey> keySelector,
        IEqualityComparer<TKey> comparer = null)
        => source.Distinct(new GenericEqualityComparer<T, TKey>(keySelector, comparer));
}

// Same call-site syntax as .NET 6+
var distinctPeople = people.DistinctBy(p => p.Id).ToList();
```

---

## 5. Performance-Critical: HashSet-Based Approach

```csharp
public static IEnumerable<T> DistinctByHashSet<T, TKey>(
    this IEnumerable<T> source,
    Func<T, TKey> keySelector)
{
    var seen = new HashSet<TKey>();
    foreach (var element in source)
        if (seen.Add(keySelector(element)))
            yield return element;
}
```

This streams results lazily and is the fastest option for large collections.

---

## Summary

| Scenario | Recommended Approach |
|---|---|
| .NET 6+ | `DistinctBy(p => p.Id)` |
| Older .NET, quick solution | `GroupBy` + `Select(g => g.First())` |
| Older .NET, reusable | Generic `IEqualityComparer<T>` extension |
| Large collections / perf-critical | HashSet-based streaming extension |

For your specific example (`Person1` and `Person3`), all approaches produce the same result — the **first** element encountered for each distinct key.
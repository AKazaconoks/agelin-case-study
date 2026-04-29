<!-- after / csharp-expert / so-489258-linq-distinct-by-property / run 1 -->

**Duration**: 57.1s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the full answer from the C# expert agent:

---

## Using LINQ `Distinct` on a List by Specific Properties

There are several approaches, ordered from most targeted to most flexible.

---

### Approach 1: Built-in `DistinctBy` (.NET 6+) — **Recommended**

```csharp
// Single property
var distinct = people.DistinctBy(p => p.Id).ToList();

// Multiple properties (anonymous type or tuple)
var distinct = people.DistinctBy(p => new { p.Id, p.Name }).ToList();
var distinct = people.DistinctBy(p => (p.Id, p.Name)).ToList();
```

Zero boilerplate. Framework-optimized. This should be your default for .NET 6+.

---

### Approach 2: Custom `DistinctBy` Extension (Pre-.NET 6)

```csharp
public static class EnumerableExtensions
{
    public static IEnumerable<TSource> DistinctBy<TSource, TKey>(
        this IEnumerable<TSource> source,
        Func<TSource, TKey> keySelector,
        IEqualityComparer<TKey>? comparer = null)
    {
        var seen = new HashSet<TKey>(comparer);
        foreach (var element in source)
            if (seen.Add(keySelector(element)))
                yield return element;
    }
}

// Usage
var distinct = people.DistinctBy(p => p.Id).ToList();
```

Streaming (no full buffer), composable, and doesn't touch `Person` at all.

---

### Approach 3: `IEqualityComparer<T>` — Most Flexible

Use this when you need multiple distinct comparison strategies without modifying the class:

```csharp
public class PersonIdComparer : IEqualityComparer<Person>
{
    public bool Equals(Person? x, Person? y)
    {
        if (ReferenceEquals(x, y)) return true;
        if (x is null || y is null) return false;
        return x.Id == y.Id;
    }

    public int GetHashCode(Person obj) => obj?.Id.GetHashCode() ?? 0;
}

// Multiple properties
public class PersonIdNameComparer : IEqualityComparer<Person>
{
    public bool Equals(Person? x, Person? y)
    {
        if (ReferenceEquals(x, y)) return true;
        if (x is null || y is null) return false;
        return x.Id == y.Id && string.Equals(x.Name, y.Name, StringComparison.Ordinal);
    }

    public int GetHashCode(Person obj) => HashCode.Combine(obj.Id, obj.Name);
}

// Usage
var distinct = people.Distinct(new PersonIdComparer()).ToList();
```

**Key rule:** `GetHashCode` must be consistent with `Equals` — objects that compare equal must return the same hash. Use `HashCode.Combine()` when hashing multiple properties.

---

### Approach 4: Override `Equals`/`GetHashCode` on the Class

```csharp
public class Person
{
    public int Id { get; set; }
    public string Name { get; set; }

    public override bool Equals(object? obj)
        => obj is Person other && Id == other.Id;

    public override int GetHashCode() => Id.GetHashCode();
}

// Now plain Distinct() works
var distinct = people.Distinct().ToList();
```

**Caution:** This changes how `Person` behaves in *every* dictionary, `HashSet`, and equality check in your codebase — not just this one query. Only do this if `Id` truly represents the object's identity everywhere.

---

### Approach 5: `GroupBy` + `First()` — Workaround / Most Versatile

```csharp
var distinct = people.GroupBy(p => p.Id)
                     .Select(g => g.First())
                     .ToList();

// Multiple properties
var distinct = people.GroupBy(p => new { p.Id, p.Name })
                     .Select(g => g.First())
                     .ToList();
```

More memory overhead than the other approaches (builds full groups), but useful when you also need to inspect or count duplicates.

---

### Summary

| Approach | .NET version | Modifies class? | Reusable? | Best for |
|---|---|---|---|---|
| `DistinctBy()` (built-in) | .NET 6+ | No | Yes | Default choice |
| Custom `DistinctBy` extension | Any | No | Yes | Pre-.NET 6 |
| `IEqualityComparer<T>` | Any | No | Yes | Multiple strategies |
| Override `Equals`/`GetHashCode` | Any | **Yes** | Implicit | True identity key |
| `GroupBy` + `First()` | Any | No | No | Need to inspect duplicates |
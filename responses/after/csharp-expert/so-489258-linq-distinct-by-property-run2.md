<!-- after / csharp-expert / so-489258-linq-distinct-by-property / run 2 -->

**Duration**: 37.1s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here's a comprehensive answer covering all the approaches:

---

## How to use `Distinct` on complex objects in C# LINQ

There are several approaches depending on your .NET version and use case.

---

### 1. Modern Approach: `DistinctBy` (.NET 6+)

The cleanest solution — no boilerplate needed:

```csharp
var distinctPersons = people.DistinctBy(p => p.Id).ToList();
```

Multiple properties:

```csharp
var distinctPersons = people.DistinctBy(p => new { p.Id, p.Name }).ToList();
```

---

### 2. Custom `IEqualityComparer<T>`

The classic approach for older frameworks or reusable equality logic:

```csharp
public class PersonEqualityComparer : IEqualityComparer<Person>
{
    public bool Equals(Person x, Person y)
    {
        if (ReferenceEquals(x, y)) return true;
        if (x is null || y is null) return false;
        return x.Id == y.Id;
    }

    public int GetHashCode(Person obj)
        => obj?.Id.GetHashCode() ?? 0;
}

// Usage:
var distinctPersons = people.Distinct(new PersonEqualityComparer()).ToList();
```

For multiple properties, use `HashCode.Combine`:

```csharp
public int GetHashCode(Person obj)
    => obj is null ? 0 : HashCode.Combine(obj.Id, obj.Name);
```

---

### 3. `GroupBy` + `First` (Works Everywhere)

No comparer needed, works on any framework:

```csharp
var distinctPersons = people
    .GroupBy(p => p.Id)
    .Select(g => g.First())
    .ToList();
```

---

### 4. Reusable Generic Comparer

When you want `Distinct`-by-key behavior across many types:

```csharp
public class KeyEqualityComparer<T, TKey> : IEqualityComparer<T>
{
    private readonly Func<T, TKey> _keySelector;

    public KeyEqualityComparer(Func<T, TKey> keySelector)
        => _keySelector = keySelector;

    public bool Equals(T x, T y)
    {
        if (ReferenceEquals(x, y)) return true;
        if (x is null || y is null) return false;
        return EqualityComparer<TKey>.Default.Equals(_keySelector(x), _keySelector(y));
    }

    public int GetHashCode(T obj)
    {
        if (obj is null) return 0;
        var key = _keySelector(obj);
        return key?.GetHashCode() ?? 0;
    }
}

// Usage:
var distinctPersons = people
    .Distinct(new KeyEqualityComparer<Person, int>(p => p.Id))
    .ToList();
```

---

### Which to choose?

| Scenario | Recommendation |
|---|---|
| .NET 6+ | `DistinctBy` |
| Older frameworks, simple case | `GroupBy` + `First` |
| Reusable or complex equality rules | Custom `IEqualityComparer<T>` |
| Ad-hoc, different types | Generic `KeyEqualityComparer<T, TKey>` |

The important thing to remember: `Distinct()` with no arguments uses the object's `Equals`/`GetHashCode`, which by default compares **references** for classes — so two `Person` objects with the same `Id` are considered different unless you override those methods or provide a comparer.
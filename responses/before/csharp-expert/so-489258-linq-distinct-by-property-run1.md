<!-- before / csharp-expert / so-489258-linq-distinct-by-property / run 1 -->

**Duration**: 37.8s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here's the full answer from the C# expert:

---

## Using LINQ `Distinct` on Complex Object Properties

Yes, this is absolutely possible. There are several approaches depending on your .NET version.

---

### Approach 1: Custom `IEqualityComparer<T>` (works on all .NET versions)

```csharp
public class PersonIdComparer : IEqualityComparer<Person>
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
var distinctPersons = people.Distinct(new PersonIdComparer()).ToList();
```

For **multiple properties**, combine them in both methods:

```csharp
public bool Equals(Person x, Person y) =>
    x.Id == y.Id && x.Name == y.Name;

public int GetHashCode(Person obj) =>
    HashCode.Combine(obj.Id, obj.Name); // .NET Core 2.1+
```

---

### Approach 2: `GroupBy` + `Select First` (works on all .NET versions)

Often more readable without needing a separate class:

```csharp
// Single property
var distinctPersons = people
    .GroupBy(p => p.Id)
    .Select(g => g.First())
    .ToList();

// Multiple properties
var distinctPersons = people
    .GroupBy(p => new { p.Id, p.Name })
    .Select(g => g.First())
    .ToList();
```

---

### Approach 3: `DistinctBy` (.NET 6+) — recommended modern approach

```csharp
// Single property
var distinctPersons = people.DistinctBy(p => p.Id).ToList();

// Multiple properties
var distinctPersons = people.DistinctBy(p => new { p.Id, p.Name }).ToList();
```

---

### Summary

| Approach | .NET Support | Readability | Notes |
|---|---|---|---|
| `DistinctBy` | .NET 6+ | Best | Preferred if available |
| `GroupBy` + `First` | All versions | Good | No extra class needed |
| `IEqualityComparer<T>` | All versions | Verbose | Most control/reusability |

**TL;DR:** Use `DistinctBy` if you're on .NET 6+. Otherwise, `GroupBy(p => p.Id).Select(g => g.First())` is the most pragmatic alternative — no extra class required, and it works everywhere.
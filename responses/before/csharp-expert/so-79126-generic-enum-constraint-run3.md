<!-- before / csharp-expert / so-79126-generic-enum-constraint / run 3 -->

**Duration**: 54.5s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the full answer from the C# expert:

---

# Extending Enum.Parse with Generics in C#

The error you're encountering (`Constraint cannot be special class System.Enum`) indicates you're using an **older C# compiler version** (pre-7.3). The `where T : Enum` constraint was introduced in **C# 7.3** and is perfectly valid in modern C#.

---

## 1. Modern C# 7.3+ — Your Code Is Actually Correct

Your constraint `where T : Enum` **is valid in C# 7.3+**. If you're getting that error, set your language version in your `.csproj`:

```xml
<PropertyGroup>
    <LangVersion>latest</LangVersion>
</PropertyGroup>
```

Then your code with performance improvements:

```csharp
public static T GetEnumFromString<T>(string value, T defaultValue) where T : Enum
{
    if (string.IsNullOrWhiteSpace(value)) return defaultValue;

    foreach (T item in Enum.GetValues<T>())
    {
        if (string.Equals(item.ToString(), value.Trim(), StringComparison.OrdinalIgnoreCase))
            return item;
    }

    return defaultValue;
}
```

Key improvements over your original:
- `StringComparison.OrdinalIgnoreCase` instead of `.ToLower()` — avoids heap allocations
- `Enum.GetValues<T>()` (.NET 5+) for better type safety

---

## 2. Pre-C# 7.3 Workaround

Use `where T : struct` with a runtime check:

```csharp
public static T GetEnumFromString<T>(string value, T defaultValue)
    where T : struct, IConvertible
{
    if (!typeof(T).IsEnum)
        throw new ArgumentException("T must be an enumerated type");

    if (string.IsNullOrWhiteSpace(value)) return defaultValue;

    foreach (T item in Enum.GetValues(typeof(T)))
    {
        if (string.Equals(item.ToString(), value.Trim(), StringComparison.OrdinalIgnoreCase))
            return item;
    }

    return defaultValue;
}
```

---

## 3. Recommended: Use `Enum.TryParse` (C# 4+)

The cleanest approach — no manual iteration needed:

```csharp
// C# 7.3+
public static T GetEnumFromString<T>(string value, T defaultValue)
    where T : struct, Enum
{
    if (string.IsNullOrWhiteSpace(value)) return defaultValue;

    return Enum.TryParse<T>(value.Trim(), ignoreCase: true, out var result)
        ? result
        : defaultValue;
}
```

For pre-7.3, drop `Enum` from the constraint and add `if (!typeof(T).IsEnum) throw ...` at the top.

---

## 4. .NET 6+ — `Enum.Parse<T>` Generic Overload

```csharp
public static T GetEnumFromString<T>(string value, T defaultValue)
    where T : struct, Enum
{
    if (string.IsNullOrWhiteSpace(value)) return defaultValue;

    try { return Enum.Parse<T>(value.Trim(), ignoreCase: true); }
    catch (ArgumentException) { return defaultValue; }
}
```

---

## 5. Production-Ready Extension Method

```csharp
public static class EnumExtensions
{
    public static T ParseEnum<T>(string value, T defaultValue = default)
        where T : struct, Enum
    {
        if (string.IsNullOrWhiteSpace(value)) return defaultValue;

        return Enum.TryParse<T>(value.Trim(), ignoreCase: true, out var result)
            ? result
            : defaultValue;
    }

    public static T ToEnum<T>(this string value, T defaultValue = default)
        where T : struct, Enum
        => ParseEnum(value, defaultValue);
}
```

Usage:

```csharp
public enum Color { Red, Green, Blue }

var c1 = EnumExtensions.ParseEnum<Color>("red", Color.Blue);     // Color.Red
var c2 = EnumExtensions.ParseEnum<Color>("invalid", Color.Blue); // Color.Blue
var c3 = "GREEN".ToEnum<Color>();                                 // Color.Green
var c4 = "yellow".ToEnum(Color.Red);                             // Color.Red
```

---

## Summary

| Scenario | Recommended Approach |
|---|---|
| C# 7.3+ / .NET 5+ | `where T : struct, Enum` + `Enum.TryParse` |
| Pre-C# 7.3 | `where T : struct` + runtime `IsEnum` check |
| .NET 6+ | `Enum.Parse<T>` with try/catch |
| **Avoid** | Manual `.ToLower()` loops — use `StringComparison.OrdinalIgnoreCase` |

`Enum.TryParse` is the preferred approach: it's well-tested, handles edge cases, and is more performant than rolling your own iteration.
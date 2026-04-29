<!-- after / csharp-expert / so-79126-generic-enum-constraint / run 3 -->

**Duration**: 58.0s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the complete answer from the `csharp-expert` agent:

---

## Generic Enum Parsing with Default Values in C#

The error you're seeing (`Constraint cannot be special class System.Enum`) was a genuine C# limitation — here are the modern and legacy solutions.

---

### 1. Modern Solution (C# 7.3+): `where T : struct, Enum`

```csharp
public static T GetEnumFromString<T>(string value, T defaultValue)
    where T : struct, Enum
{
    if (string.IsNullOrEmpty(value))
        return defaultValue;

    return Enum.TryParse<T>(value, ignoreCase: true, out var result)
        ? result
        : defaultValue;
}
```

**Why this works**: C# 7.3 added support for `Enum` as a generic constraint when combined with `struct`. The `struct` constraint ensures a value type; `Enum` narrows it to enumerations only. No boxing, no ugly workarounds.

---

### 2. Always Validate with `Enum.IsDefined`

`Enum.TryParse` can silently succeed on numeric strings like `"999"` even when that integer isn't a named member. Guard against this:

```csharp
public static T GetEnumFromString<T>(string value, T defaultValue)
    where T : struct, Enum
{
    if (string.IsNullOrWhiteSpace(value))
        return defaultValue;

    if (Enum.TryParse<T>(value, ignoreCase: true, out var result) &&
        Enum.IsDefined(typeof(T), result))
    {
        return result;
    }

    return defaultValue;
}
```

---

### 3. Pre-C# 7.3 Workaround

If you're stuck on older C#, use `struct` alone and add a runtime guard:

```csharp
public static T GetEnumFromString<T>(string value, T defaultValue)
    where T : struct
{
    if (!typeof(T).IsEnum)
        throw new ArgumentException($"Type {typeof(T)} is not an enum");

    if (string.IsNullOrEmpty(value))
        return defaultValue;

    return Enum.TryParse<T>(value, ignoreCase: true, out var result)
        ? result
        : defaultValue;
}
```

The downside is the check is runtime, not compile-time.

---

### 4. Why Your Original String Comparison Is Problematic

```csharp
// ❌ Allocates new strings, culture-sensitive
item.ToString().ToLower().Equals(value.Trim().ToLower())

// ✅ Better if you need custom matching
string.Equals(item.ToString(), value.Trim(), StringComparison.OrdinalIgnoreCase)

// ✅ Best — built-in, optimized, handles culture correctly
Enum.TryParse<T>(value, ignoreCase: true, out var result)
```

---

### 5. Complete Production-Ready API

```csharp
public static class EnumExtensions
{
    public static T ParseOrDefault<T>(string value, T defaultValue = default)
        where T : struct, Enum
    {
        if (string.IsNullOrWhiteSpace(value))
            return defaultValue;

        if (Enum.TryParse<T>(value, ignoreCase: true, out var result) &&
            Enum.IsDefined(typeof(T), result))
        {
            return result;
        }

        return defaultValue;
    }

    public static bool TryParseEnum<T>(string value, out T result)
        where T : struct, Enum
    {
        result = default;

        if (string.IsNullOrWhiteSpace(value))
            return false;

        if (Enum.TryParse<T>(value, ignoreCase: true, out result) &&
            Enum.IsDefined(typeof(T), result))
        {
            return true;
        }

        result = default;
        return false;
    }
}
```

**Usage:**

```csharp
public enum Priority { Low = 1, Medium = 2, High = 3 }

var p1 = EnumExtensions.ParseOrDefault<Priority>("high");            // Priority.High
var p2 = EnumExtensions.ParseOrDefault("invalid", Priority.Medium); // Priority.Medium
var p3 = EnumExtensions.ParseOrDefault<Priority>("999");            // default(Priority)

if (EnumExtensions.TryParseEnum<Priority>("LOW", out var p4))
    Console.WriteLine(p4); // Low
```

---

### Summary

| Scenario | Recommendation |
|---|---|
| C# 7.3+ / .NET Core 2.1+ | `where T : struct, Enum` + `Enum.TryParse` |
| Older C# | `where T : struct` + runtime `IsEnum` check |
| Avoiding undefined values | Always add `Enum.IsDefined` check |
| String comparison | Use `ignoreCase: true`, never `.ToLower()` |
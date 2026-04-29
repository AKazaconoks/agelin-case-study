<!-- before / csharp-expert / so-79126-generic-enum-constraint / run 2 -->

**Duration**: 50.0s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here's the expert answer:

---

## The Problem with Legacy C#

Before C# 7.3, `System.Enum` couldn't be used as a generic constraint — a compiler limitation (not a runtime one) that spawned many workarounds.

---

## Modern Solution: C# 7.3+ — `where T : struct, Enum`

This just works now. The `struct` constraint ensures a value type; `Enum` ensures it's an enumeration:

```csharp
public static T GetEnumFromString<T>(string value, T defaultValue)
    where T : struct, Enum
{
    if (string.IsNullOrWhiteSpace(value))
        return defaultValue;

    return Enum.TryParse<T>(value, ignoreCase: true, out var result)
        ? result
        : defaultValue;
}
```

---

## Pre-C# 7.3 Workaround

Use `where T : struct` and add a runtime guard:

```csharp
public static T GetEnumFromString<T>(string value, T defaultValue)
    where T : struct
{
    if (!typeof(T).IsEnum)
        throw new ArgumentException($"Type {typeof(T)} is not an enum");

    if (string.IsNullOrWhiteSpace(value))
        return defaultValue;

    return Enum.TryParse<T>(value, ignoreCase: true, out var result)
        ? result
        : defaultValue;
}
```

---

## Why Your Original `foreach` Approach Is Worse

- `Enum.GetValues()` **boxes** every value, causing heap allocations on each call.
- `Enum.TryParse<T>` handles the iteration internally and far more efficiently — no manual `foreach` needed.

---

## With `Enum.IsDefined` Validation (Handles Numeric Strings)

`Enum.TryParse` will happily parse `"99"` into an enum value even if `99` isn't a named member. Add `Enum.IsDefined` to close that gap:

```csharp
public static T ParseOrDefault<T>(string value, T defaultValue = default,
    bool validateDefined = true) where T : struct, Enum
{
    if (string.IsNullOrWhiteSpace(value))
        return defaultValue;

    if (!Enum.TryParse<T>(value, ignoreCase: true, out var result))
        return defaultValue;

    if (validateDefined && !Enum.IsDefined(typeof(T), result))
        return defaultValue;

    return result;
}
```

---

## Recommended Final Form (as an extension method)

```csharp
public static T ParseEnumOrDefault<T>(this string value, T defaultValue = default)
    where T : struct, Enum
{
    return string.IsNullOrWhiteSpace(value)
        ? defaultValue
        : Enum.TryParse<T>(value, ignoreCase: true, out var result)
            ? result
            : defaultValue;
}
```

**Usage:**

```csharp
public enum Status { Active, Inactive, Pending }

var s1 = "active".ParseEnumOrDefault<Status>();           // Status.Active
var s2 = "invalid".ParseEnumOrDefault(Status.Pending);    // Status.Pending
var s3 = "".ParseEnumOrDefault(Status.Active);            // Status.Active
```

---

**Summary of key takeaways:**

| Concern | Solution |
|---|---|
| Enum generic constraint | `where T : struct, Enum` (C# 7.3+) |
| Case-insensitive parsing | `Enum.TryParse(..., ignoreCase: true, ...)` |
| Avoid boxing/allocations | Drop the `foreach` over `GetValues()` |
| Guard against undefined numerics | Add `Enum.IsDefined` check |
<!-- before / csharp-expert / so-79126-generic-enum-constraint / run 1 -->

**Duration**: 31.8s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
The error you're encountering is because you're using a version of C# older than 7.3. Here's what the C# expert recommends:

---

## Modern Solution (C# 7.3+)

The `where T : Enum` constraint was introduced in **C# 7.3**, so if you can upgrade, your original code works with one key improvement — use `Enum.TryParse` instead of manual iteration:

```csharp
public static T GetEnumFromString<T>(string value, T defaultValue) where T : Enum =>
    Enum.TryParse<T>(value, ignoreCase: true, out var result) ? result : defaultValue;
```

## Pre-C# 7.3 Workaround

Use the `struct` constraint combined with a runtime type check:

```csharp
public static T GetEnumFromString<T>(string value, T defaultValue) 
    where T : struct, IConvertible
{
    if (!typeof(T).IsEnum)
        throw new ArgumentException("T must be an enumerated type");

    if (string.IsNullOrWhiteSpace(value)) 
        return defaultValue;

    return Enum.TryParse<T>(value, ignoreCase: true, out var result) 
        ? result 
        : defaultValue;
}
```

## Two additional improvements over your original code

1. **Avoid `.ToLower()` for comparisons** — it has cultural-sensitivity bugs. Pass `ignoreCase: true` to `Enum.TryParse` instead, which uses ordinal comparison correctly.

2. **No need to loop `Enum.GetValues`** — `Enum.TryParse` handles both the case-insensitive matching and whitespace trimming internally, and is significantly faster.

## Usage

```csharp
enum Color { Red, Green, Blue }

GetEnumFromString("red",    Color.Blue);  // Color.Red
GetEnumFromString("RED",    Color.Blue);  // Color.Red
GetEnumFromString("yellow", Color.Blue);  // Color.Blue (default)
GetEnumFromString("",       Color.Blue);  // Color.Blue (default)
```
<!-- after / csharp-expert / so-79126-generic-enum-constraint / run 2 -->

**Duration**: 36.0s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here's the complete answer from the C# expert:

---

## Why the Constraint Error Occurs

Before C# 7.3, the compiler didn't allow `where T : Enum` because `System.Enum` was considered a "special class." C# 7.3 introduced explicit enum constraints, solving this cleanly.

---

## Modern Solution (C# 7.3+)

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

**Usage:**
```csharp
enum Status { Active, Inactive, Pending }

var s1 = GetEnumFromString("active",  Status.Inactive);  // Status.Active
var s2 = GetEnumFromString("UNKNOWN", Status.Inactive);  // Status.Inactive
var s3 = GetEnumFromString("PENDING", Status.Active);    // Status.Pending
```

---

## Pre-C# 7.3 Workaround

```csharp
public static T GetEnumFromString<T>(string value, T defaultValue) 
    where T : struct
{
    if (!typeof(T).IsEnum)
        throw new ArgumentException($"Type {typeof(T)} is not an enum.");
    
    if (string.IsNullOrWhiteSpace(value)) 
        return defaultValue;
    
    return Enum.TryParse<T>(value, ignoreCase: true, out var result) 
        ? result 
        : defaultValue;
}
```

---

## Key Improvements Over Your Original Code

| Issue in original | Fix |
|---|---|
| Manual `foreach` loop | `Enum.TryParse` handles it internally — faster |
| `.ToLower()` allocations | `ignoreCase: true` uses `OrdinalIgnoreCase` — no allocations |
| Manual `.Trim()` | `TryParse` handles trimming |
| `IsNullOrEmpty` | `IsNullOrWhiteSpace` covers more edge cases |

The `where T : struct, Enum` double constraint is the key: `struct` prevents reference types, and `Enum` (C# 7.3+) enforces the enum restriction at compile time with no runtime boxing. No loop, no `ToLower()`, no ugly `Type` parameter needed.
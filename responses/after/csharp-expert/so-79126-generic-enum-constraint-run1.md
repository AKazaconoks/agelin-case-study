<!-- after / csharp-expert / so-79126-generic-enum-constraint / run 1 -->

**Duration**: 28.5s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here's the answer from the C# expert:

---

## The Fix

The `where T : Enum` constraint was introduced in **C# 7.3** (.NET Core 2.1+ / .NET Framework 4.7.1+). If you're on a modern toolchain, it just works — and you can also drop the manual `foreach` loop entirely in favor of `Enum.TryParse`.

### Modern C# 7.3+ (recommended)

```csharp
public static T GetEnumFromString<T>(string value, T defaultValue) where T : struct, Enum
{
    if (string.IsNullOrWhiteSpace(value))
        return defaultValue;

    return Enum.TryParse<T>(value, ignoreCase: true, out var result)
        ? result
        : defaultValue;
}
```

Note the constraint is `where T : struct, Enum` — both are required. `struct` excludes nullable enums and reference types; `Enum` restricts to actual enum types. `Enum.TryParse` with `ignoreCase: true` replaces your entire `foreach` loop.

---

### Pre-C# 7.3 workaround

```csharp
public static T GetEnumFromString<T>(string value, T defaultValue) where T : struct
{
    if (!typeof(T).IsEnum)
        throw new ArgumentException($"Type {typeof(T)} is not an enum", nameof(T));

    if (string.IsNullOrWhiteSpace(value))
        return defaultValue;

    return Enum.TryParse<T>(value, ignoreCase: true, out var result)
        ? result
        : defaultValue;
}
```

Use `where T : struct` and add a runtime `typeof(T).IsEnum` guard. The compiler can't enforce it statically, but the check is cheap. Alternatively, `where T : struct, IConvertible` gives a slightly tighter compile-time signal since all enums implement `IConvertible` (though so do primitives like `int`).

---

### Key takeaways

| | |
|---|---|
| **C# 7.3+** | `where T : struct, Enum` — compiler-enforced, clean |
| **Pre-7.3** | `where T : struct` + `typeof(T).IsEnum` runtime check |
| **`Enum.TryParse(..., ignoreCase: true)`** | Eliminates the manual `foreach`/`ToLower` loop |
| **`IsNullOrWhiteSpace`** | More robust than `IsNullOrEmpty` for user-facing input |
<!-- after / csharp-expert / so-9343594-async-from-sync / run 2 -->

**Duration**: 43.7s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
## Calling Async Methods from Synchronous Code in C#

Yes, it's absolutely possible. Here's a complete breakdown:

---

### 1. The Simple (But Risky) Approaches

```csharp
public void SyncMethod()
{
    FooAsync().GetAwaiter().GetResult();  // Option 1
    FooAsync().Wait();                    // Option 2
    var result = GetDataAsync().Result;   // Option 3 (for Task<T>)
}
```

These work fine in **console apps**, but carry a **deadlock risk** in UI (WPF/WinForms) and ASP.NET contexts.

---

### 2. The Deadlock Problem

The deadlock is caused by the `SynchronizationContext`:

```csharp
// In an ASP.NET controller or WPF event handler:
public void BadExample()
{
    FooAsync().Wait(); // DEADLOCK
}

public async Task FooAsync()
{
    await SomeNetworkCallAsync();
    // Tries to resume on the original context (UI/request thread)
    // but that thread is blocked by .Wait() above → deadlock
}
```

**What happens:**
1. `.Wait()` blocks the current thread (UI or ASP.NET request thread)
2. The async method hits `await` and yields
3. On completion, it tries to resume on the original captured context
4. That context thread is blocked → **deadlock**

---

### 3. Safe Patterns

**Pattern 1 — `Task.Run` to escape the sync context (recommended for UI/ASP.NET):**

```csharp
public void SafeSyncMethod()
{
    Task.Run(async () => await FooAsync()).GetAwaiter().GetResult();
}
```

**Pattern 2 — `ConfigureAwait(false)` inside the async method:**

```csharp
public async Task FooAsync()
{
    await SomeNetworkCallAsync().ConfigureAwait(false); // don't capture context
}

public void SyncMethod()
{
    FooAsync().GetAwaiter().GetResult(); // safe now
}
```

**Pattern 3 — Reusable helper:**

```csharp
public static class AsyncHelper
{
    public static void RunSync(Func<Task> task) =>
        Task.Run(task).GetAwaiter().GetResult();

    public static T RunSync<T>(Func<Task<T>> task) =>
        Task.Run(task).GetAwaiter().GetResult();
}

// Usage:
AsyncHelper.RunSync(() => FooAsync());
var result = AsyncHelper.RunSync(() => GetDataAsync());
```

---

### 4. When to Use What

| Context | Recommended Approach |
|---|---|
| Console apps | `.GetAwaiter().GetResult()` directly |
| ASP.NET / Web APIs | `Task.Run(...).GetAwaiter().GetResult()` |
| WPF / WinForms | `Task.Run(...).GetAwaiter().GetResult()` |
| Library code | Design with `ConfigureAwait(false)` throughout |
| New code | **Go fully async** (best long-term) |

---

### Key Takeaways

- **Prefer going fully async** when possible — it's the cleanest solution and avoids all of this.
- **Use `Task.Run`** when you must block in a context that has a `SynchronizationContext`.
- **Use `ConfigureAwait(false)`** in library/reusable async code.
- **Avoid `.Result` and `.Wait()`** in ASP.NET and UI contexts.
- **Console apps / background services** are generally safe with simple `.GetAwaiter().GetResult()` since they have no sync context.
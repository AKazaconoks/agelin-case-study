<!-- before / csharp-expert / so-9343594-async-from-sync / run 1 -->

**Duration**: 56.2s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the expert answer from the C# agent:

---

# Calling Async Methods from Synchronous Code in C#

Yes, it's absolutely possible — but it comes with important pitfalls. Here's a comprehensive guide.

---

## 1. Basic Approaches

### `.Wait()` Method
```csharp
public void SyncMethod()
{
    FooAsync().Wait();
}
```

### `.Result` Property
```csharp
public string SyncMethod()
{
    return FooAsync().Result;
}
```

### `GetAwaiter().GetResult()` *(preferred over `.Result`)*
```csharp
public string SyncMethod()
{
    return FooAsync().GetAwaiter().GetResult();
}
```

> **Why prefer `GetAwaiter().GetResult()` over `.Result`?**  
> `.Result` wraps exceptions in an `AggregateException`. `GetAwaiter().GetResult()` unwraps and throws the original exception directly — much cleaner.

---

## 2. The Deadlock Problem

All three basic approaches **can deadlock** in:
- ASP.NET Framework (classic)
- WPF / WinForms (UI thread)
- Any environment with a custom `SynchronizationContext`

### Why it happens

```csharp
// This WILL deadlock in ASP.NET Framework
public ActionResult MyAction()
{
    var result = GetDataAsync().Result; // Deadlock!
    return View(result);
}

public async Task<string> GetDataAsync()
{
    await SomeAsyncOperation(); // Tries to resume on the captured context
    return "data";
}
```

1. `GetDataAsync()` captures the current `SynchronizationContext`
2. `.Result` blocks that thread waiting for completion
3. `await` tries to resume on the original (now blocked) thread
4. **Deadlock**

---

## 3. Safe Patterns to Avoid Deadlocks

### Pattern 1: `ConfigureAwait(false)` in your async methods
```csharp
public async Task<string> GetDataAsync()
{
    await SomeAsyncOperation().ConfigureAwait(false);
    return "data";
}

// Now safe to call synchronously
public string SyncMethod()
{
    return GetDataAsync().GetAwaiter().GetResult();
}
```
Use this in library/reusable code. It tells the continuation not to marshal back to the original context.

### Pattern 2: `Task.Run()` to escape the `SynchronizationContext`
```csharp
public string SyncMethod()
{
    return Task.Run(async () => await GetDataAsync()).GetAwaiter().GetResult();
}
```
Runs the async work on a thread-pool thread (which has no `SynchronizationContext`), eliminating the deadlock source. **This is the safest general-purpose fix** when you can't modify the async methods.

### Pattern 3: `AsyncHelper` (custom `TaskFactory`)
```csharp
public static class AsyncHelper
{
    private static readonly TaskFactory taskFactory = new TaskFactory(
        CancellationToken.None,
        TaskCreationOptions.None,
        TaskContinuationOptions.None,
        TaskScheduler.Default);

    public static TResult RunSync<TResult>(Func<Task<TResult>> func)
        => taskFactory.StartNew(func).Unwrap().GetAwaiter().GetResult();

    public static void RunSync(Func<Task> func)
        => taskFactory.StartNew(func).Unwrap().GetAwaiter().GetResult();
}

// Usage
public string SyncMethod()
{
    return AsyncHelper.RunSync(() => GetDataAsync());
}
```

---

## 4. When Each Approach Is Safe

| Environment | Safe approach |
|---|---|
| Console app / ASP.NET Core | `.GetAwaiter().GetResult()` directly |
| ASP.NET Framework | `Task.Run(...).GetAwaiter().GetResult()` or `AsyncHelper` |
| WPF/WinForms UI thread | `Task.Run(...).GetAwaiter().GetResult()` |
| Library code | Add `ConfigureAwait(false)` throughout |

---

## 5. Prefer "Async All the Way"

The real best practice is to avoid this situation entirely:

```csharp
// Avoid:
public ActionResult MyAction()
{
    var data = GetDataAsync().Result;
    return View(data);
}

// Prefer:
public async Task<ActionResult> MyAction()
{
    var data = await GetDataAsync();
    return View(data);
}
```

Making your calling method `async` propagates upward ("async all the way"), which avoids blocking threads and eliminates the deadlock risk entirely. In modern ASP.NET Core this is the standard pattern.

---

## 6. Cancellation & Timeouts

If you must block synchronously, consider adding a timeout:

```csharp
public string SyncCallWithTimeout()
{
    using var cts = new CancellationTokenSource(TimeSpan.FromSeconds(30));
    return Task.Run(async () => await GetDataAsync(cts.Token), cts.Token)
               .GetAwaiter()
               .GetResult();
}
```

---

## Summary

| Approach | Risk | Best for |
|---|---|---|
| `.Result` / `.Wait()` | Deadlock-prone, wraps exceptions | Avoid unless context is safe |
| `.GetAwaiter().GetResult()` | Deadlock-prone, but cleaner exceptions | Console / thread-pool contexts |
| `Task.Run(...).GetAwaiter().GetResult()` | Safe | General-purpose sync-over-async |
| `ConfigureAwait(false)` in async methods | Safe | Library code |
| Async all the way | No risk | **The right long-term approach** |
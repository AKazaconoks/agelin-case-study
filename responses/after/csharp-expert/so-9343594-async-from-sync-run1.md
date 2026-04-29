<!-- after / csharp-expert / so-9343594-async-from-sync / run 1 -->

**Duration**: 57.6s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
# Calling Async Methods from Synchronous Code in C#

Yes, it's absolutely possible — here's a comprehensive breakdown:

---

## 1. Direct Blocking Approaches

### `.GetAwaiter().GetResult()` — **Preferred**

```csharp
public void SyncMethod()
{
    FooAsync().GetAwaiter().GetResult();
}
```

### `.Result` and `.Wait()`

```csharp
FooAsync().Result;   // blocks; wraps exceptions in AggregateException
FooAsync().Wait();   // same wrapping behavior
```

**Key difference:** `.GetAwaiter().GetResult()` unwraps `AggregateException` and rethrows the original exception — always prefer it over `.Result`/`.Wait()`.

---

## 2. The Deadlock Problem

Blocking on async code is **dangerous** in environments with a `SynchronizationContext` (ASP.NET Framework, WinForms, WPF):

```csharp
// DEADLOCK in ASP.NET Framework
public ActionResult Bad()
{
    var result = SomeAsyncMethod().Result; // thread is blocked here...
    return View(result);
}

public async Task<string> SomeAsyncMethod()
{
    await httpClient.GetStringAsync(url);
    // ...continuation tries to resume on the captured context,
    // but that context thread is already blocked above → deadlock
    return "data";
}
```

**Fix: use `ConfigureAwait(false)` in the async method:**

```csharp
public async Task<string> SomeAsyncMethod()
{
    var data = await httpClient.GetStringAsync(url).ConfigureAwait(false);
    return data;
}
// Now .GetAwaiter().GetResult() won't deadlock
```

---

## 3. `Task.Run` as an Escape Hatch

When you can't add `ConfigureAwait(false)` throughout the async call chain, offload to the thread pool:

```csharp
public string CallFromSync()
{
    return Task.Run(() => FooAsync()).GetAwaiter().GetResult();
}
```

`Task.Run` strips the captured `SynchronizationContext`, eliminating the deadlock risk. Use this as a **temporary bridge** in legacy code, not as a permanent pattern — it adds thread-pool overhead and context-switching cost.

---

## 4. "Async All the Way" — The Right Long-Term Answer

The safest solution is to propagate `async` up your call stack:

```csharp
// ❌ Blocking
public string GetData() => GetDataAsync().GetAwaiter().GetResult();

// ✓ Async all the way
public async Task<string> GetDataAsync()
{
    return await SomeOperation().ConfigureAwait(false);
}
```

Benefits: no deadlock risk, better thread-pool utilization, proper cancellation support.

---

## 5. Platform-Specific Patterns

### `AsyncHelper` (.NET Framework legacy codebases)

```csharp
public static class AsyncHelper
{
    private static readonly TaskFactory _taskFactory = new TaskFactory(
        CancellationToken.None,
        TaskCreationOptions.None,
        TaskContinuationOptions.None,
        TaskScheduler.Default);

    public static TResult RunSync<TResult>(Func<Task<TResult>> func)
        => _taskFactory.StartNew(func).Unwrap().GetAwaiter().GetResult();

    public static void RunSync(Func<Task> func)
        => _taskFactory.StartNew(func).Unwrap().GetAwaiter().GetResult();
}

// Usage
var result = AsyncHelper.RunSync(() => FooAsync());
```

### `JoinableTaskFactory` (Visual Studio SDK)

```csharp
ThreadHelper.JoinableTaskFactory.Run(async () =>
{
    await FooAsync().ConfigureAwait(false);
});
```

---

## 6. Modern .NET (6+) Notes

- **ASP.NET Core** has no `SynchronizationContext` — deadlocks from this pattern are not a concern there.
- **Console apps** also have no `SynchronizationContext` by default.
- In these environments, `.GetAwaiter().GetResult()` is safe, though still suboptimal vs. full async.

---

## Summary

| Approach | Safe? | Exception Handling | Use When |
|---|---|---|---|
| `.GetAwaiter().GetResult()` | Context-dependent | Unwraps `AggregateException` | Preferred blocking call |
| `.Result` / `.Wait()` | Context-dependent | Wraps in `AggregateException` | Avoid |
| `Task.Run(...).GetAwaiter().GetResult()` | Yes | Unwraps | Legacy code, can't change async chain |
| Async all the way | Yes | Normal | Best long-term solution |

**Bottom line:** Use `.GetAwaiter().GetResult()` with `ConfigureAwait(false)` in the async methods, or use `Task.Run` as a bridge. But the real fix is to make your callers async too.
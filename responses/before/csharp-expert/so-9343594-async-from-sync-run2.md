<!-- before / csharp-expert / so-9343594-async-from-sync / run 2 -->

**Duration**: 74.1s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 74.10s > 60s

---
Here is the full answer from the C# expert:

---

## Calling async methods from synchronous code in C\#

Yes, it is absolutely possible — but it comes with important considerations around deadlocks, performance, and best practices.

---

## 1. Primary Recommended Approach: Async All the Way Down

The **best** approach is to make the calling method `async` as well:

```csharp
// Instead of blocking, propagate async upward:
public async Task AsynchronousMethod()
{
    await Foo();
}
```

---

## 2. `.GetAwaiter().GetResult()` vs `.Result` vs `.Wait()`

```csharp
public async Task<string> FooAsync()
{
    await Task.Delay(1000);
    return "Hello World";
}

public void CallingMethod()
{
    // RECOMMENDED: Unwraps exceptions properly, preserves original stack trace
    string result1 = FooAsync().GetAwaiter().GetResult();

    // AVOID: Wraps exceptions in AggregateException, can deadlock
    string result2 = FooAsync().Result;

    // AVOID: Same problems as .Result, but for void return
    FooAsync().Wait();
}
```

**Key differences:**
- **`.GetAwaiter().GetResult()`** — unwraps exceptions correctly, preserves the original stack trace
- **`.Result`** — wraps exceptions in `AggregateException`, can cause deadlocks
- **`.Wait()`** — same as `.Result` but no return value; also wraps exceptions in `AggregateException`

---

## 3. Deadlock Risks and When They Occur

Deadlocks typically occur when a `SynchronizationContext` is present — e.g., **ASP.NET Classic**, **WinForms**, **WPF**:

```csharp
// DANGEROUS in ASP.NET Classic or UI apps — will deadlock:
public void SynchronousMethod()
{
    var result = FooAsync().Result; // blocks thread
}

public async Task<string> FooAsync()
{
    await Task.Delay(1000); // tries to resume on original context...
    return "Never returns — that context is blocked!";
}
```

**Why it deadlocks:**
1. Sync method blocks the thread waiting for the async method.
2. Async continuation tries to resume on the captured `SynchronizationContext`.
3. But that context is blocked by step 1 — classic deadlock.

---

## 4. When Blocking Is Safe

```csharp
// Console apps — no SynchronizationContext by default
static void Main(string[] args)
{
    string result = FooAsync().GetAwaiter().GetResult(); // safe
}

// Thread pool threads — also no SynchronizationContext
Task.Run(() =>
{
    string result = FooAsync().GetAwaiter().GetResult(); // safe
});
```

Safe contexts: **console apps**, **thread pool threads**, **background services/workers**.

---

## 5. `Task.Run(...)` Pattern for Avoiding Deadlocks

When you must call async code from a context that has a `SynchronizationContext`:

```csharp
// Safe in ASP.NET Classic, WinForms, WPF:
public string CallAsyncSafely()
{
    // Offloads to a thread pool thread, which has no SynchronizationContext
    return Task.Run(async () => await FooAsync()).GetAwaiter().GetResult();
}
```

---

## 6. Library Solutions

### `Nito.AsyncEx` (`AsyncContext.Run`)

```csharp
// Install-Package Nito.AsyncEx
using Nito.AsyncEx;

string result = AsyncContext.Run(() => FooAsync());
```

### Custom `AsyncHelper`

```csharp
public static class AsyncHelper
{
    private static readonly TaskFactory TaskFactory = new TaskFactory(
        CancellationToken.None,
        TaskCreationOptions.None,
        TaskContinuationOptions.None,
        TaskScheduler.Default);

    public static TResult RunSync<TResult>(Func<Task<TResult>> func)
        => TaskFactory.StartNew(func).Unwrap().GetAwaiter().GetResult();

    public static void RunSync(Func<Task> func)
        => TaskFactory.StartNew(func).Unwrap().GetAwaiter().GetResult();
}

// Usage:
string result = AsyncHelper.RunSync(() => FooAsync());
```

---

## 7. Smart Context-Aware Helper

```csharp
public T ExecuteAsync<T>(Func<Task<T>> asyncMethod)
{
    if (System.Threading.SynchronizationContext.Current != null)
        return Task.Run(async () => await asyncMethod()).GetAwaiter().GetResult();
    else
        return asyncMethod().GetAwaiter().GetResult();
}
```

---

## Summary

| Approach | Safe context | Risk |
|---|---|---|
| `await` (async all the way) | Everywhere | None — **recommended** |
| `.GetAwaiter().GetResult()` | Console / thread pool | Deadlocks if `SynchronizationContext` present |
| `Task.Run(...).GetAwaiter().GetResult()` | Everywhere | Slight overhead from thread switch |
| `Nito.AsyncEx.AsyncContext.Run` | Everywhere | Extra dependency |
| `.Result` / `.Wait()` | Console / thread pool | Wraps exceptions in `AggregateException`, deadlock-prone |

**Long-term**: Gradually migrate your codebase to async throughout, starting from entry points and working inward. The `Task.Run(...).GetAwaiter().GetResult()` pattern is a solid bridge in the meantime.
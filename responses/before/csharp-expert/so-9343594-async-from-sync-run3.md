<!-- before / csharp-expert / so-9343594-async-from-sync / run 3 -->

**Duration**: 61.2s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 61.18s > 60s

---
Here is the expert answer from the C# agent:

---

# Calling Async Methods from Synchronous Code in C#

Yes, it's possible — but it requires understanding the deadlock risks involved.

---

## 1. Simple Blocking Approaches (and Their Danger)

```csharp
public void SynchronousMethod()
{
    // Option A: GetAwaiter().GetResult() — preferred over .Result
    string result1 = FooAsync().GetAwaiter().GetResult();

    // Option B: .Result property
    string result2 = FooAsync().Result;

    // Option C: .Wait() for void-returning tasks
    FooAsync().Wait();
}
```

**Warning:** These can deadlock in ASP.NET Classic, WinForms, and WPF.

---

## 2. Why Deadlocks Happen

When a `SynchronizationContext` exists (UI apps, classic ASP.NET), a deadlock cycle occurs:

1. Sync code calls `.Result` — **blocks** the current thread/context
2. Async method runs; when `await` completes, it tries to **resume on the original context**
3. But that context is blocked waiting for the task — **deadlock**

---

## 3. `ConfigureAwait(false)` as a Mitigation

Prevents the async method from resuming on the original context:

```csharp
public async Task<string> SafeAsyncMethod()
{
    await Task.Delay(1000).ConfigureAwait(false);
    await SomeOtherAsync().ConfigureAwait(false);
    return "Data";
}

// Now this won't deadlock
string result = SafeAsyncMethod().GetAwaiter().GetResult();
```

**Caveat:** `ConfigureAwait(false)` must be applied to **every** `await` in the entire call chain.

---

## 4. `Task.Run()` — Safe ThreadPool Approach

Offloads the work to the ThreadPool where there's no captured context:

```csharp
public void SynchronousMethod()
{
    string result = Task.Run(() => FooAsync()).GetAwaiter().GetResult();
}
```

- Avoids deadlocks reliably
- Small overhead from extra thread allocation

---

## 5. `AsyncHelper` Pattern (Stephen Cleary's Approach)

For complex cases, a custom helper dispatches the work onto the default scheduler explicitly:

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
string result = AsyncHelper.RunSync(() => FooAsync());
```

---

## 6. Console Apps / Top-Level Statements — Safest for Blocking

Console apps have **no** `SynchronizationContext` by default, so `.GetAwaiter().GetResult()` is generally safe:

```csharp
// Program.cs
string result = FooAsync().GetAwaiter().GetResult();
Console.WriteLine(result);
```

---

## 7. Best Practice: Async All the Way

The real fix is to propagate `async` up the call chain:

```csharp
// Instead of blocking:
public string ProcessData() => FetchDataAsync().Result; // risky

// Prefer:
public async Task<string> ProcessDataAsync() => await FetchDataAsync(); // safe
```

---

## Summary Table

| Approach | Safe in UI/ASP.NET Classic? | Notes |
|---|---|---|
| `.Result` / `.Wait()` | No | Deadlock risk |
| `.GetAwaiter().GetResult()` | No | Slightly cleaner, same risk |
| `ConfigureAwait(false)` everywhere | Yes | Must be disciplined throughout |
| `Task.Run(...).GetAwaiter().GetResult()` | Yes | Minor thread overhead |
| `AsyncHelper.RunSync(...)` | Yes | Most robust for complex cases |
| **Async all the way** | Yes | **Recommended long-term approach** |
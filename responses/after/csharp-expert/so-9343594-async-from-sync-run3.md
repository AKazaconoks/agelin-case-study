<!-- after / csharp-expert / so-9343594-async-from-sync / run 3 -->

**Duration**: 65.7s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 65.66s > 60s

---
Here is the full answer from the C# expert:

---

## How to Call Async Methods from Synchronous Code in C#

Multiple approaches exist, each with different trade-offs around deadlock risk, performance, and context.

---

### 1. The Simplest Approaches

```csharp
// GetAwaiter().GetResult() — generally preferred: preserves original exception
public void SyncMethod()
{
    var result = SomeAsyncMethod().GetAwaiter().GetResult();
}

// .Result — wraps exceptions in AggregateException
public void SyncMethod2()
{
    var result = SomeAsyncMethod().Result;
}

// .Wait() — for Task (no return value), also wraps exceptions
public void SyncMethod3()
{
    SomeAsyncVoidMethod().Wait();
}
```

**Key difference**: `.GetAwaiter().GetResult()` rethrows the original exception; `.Result` and `.Wait()` wrap it in `AggregateException`.

---

### 2. The Deadlock Problem

```csharp
// ASP.NET Classic / WinForms / WPF — WILL DEADLOCK
public ActionResult BadExample()
{
    var result = HttpClient.GetStringAsync("https://api.example.com").Result; // DEADLOCK!
    return View(result);
}

// Safer: ConfigureAwait(false) breaks the deadlock
public ActionResult SaferExample()
{
    var result = HttpClient.GetStringAsync("https://api.example.com")
        .ConfigureAwait(false)
        .GetAwaiter()
        .GetResult();
    return View(result);
}
```

**Why deadlocks happen**: The async method captures the synchronization context (UI thread, ASP.NET request context). After the `await`, it tries to resume on that same context — but it's blocked waiting for the Task to finish. Classic deadlock.

---

### 3. Context-Specific Patterns

**Console apps — safe (no SynchronizationContext)**
```csharp
static void Main(string[] args)
{
    var result = CallWebApiAsync().GetAwaiter().GetResult();
    Console.WriteLine(result);
}
```

**ASP.NET Core — safe (no SynchronizationContext by default)**
```csharp
public IActionResult Index()
{
    var data = _httpClient.GetStringAsync("https://api.example.com")
        .GetAwaiter().GetResult();
    return View(data);
}
```

**ASP.NET Classic — high deadlock risk, use `ConfigureAwait(false)` or go fully async**
```csharp
// BEST: Go async all the way
public async Task<ActionResult> Index()
{
    var data = await CallApiAsync();
    return View(data);
}
```

**WinForms/WPF — proper async event handlers**
```csharp
// BAD: Freezes UI
private void Button_Click(object sender, EventArgs e)
{
    var result = LoadDataAsync().Result; // DEADLOCK!
}

// GOOD: async void is acceptable for event handlers
private async void Button_Click(object sender, EventArgs e)
{
    var result = await LoadDataAsync();
    MessageBox.Show(result);
}
```

---

### 4. The Robust Solution: `AsyncContext` from Nito.AsyncEx

Install via NuGet: `Nito.AsyncEx`

```csharp
using Nito.AsyncEx;

public string GetUserData(int userId)
{
    // Creates a nested message loop — eliminates deadlock risk in any context
    return AsyncContext.Run(async () =>
    {
        var response = await _httpClient.GetAsync($"https://api.example.com/users/{userId}");
        return await response.Content.ReadAsStringAsync();
    });
}
```

This is the safest approach when you absolutely cannot make the calling code async.

---

### 5. When It's Safe to Block vs. Go Fully Async

| Scenario | Safe to Block? | Recommended Approach |
|---|---|---|
| Console app | Yes | `.GetAwaiter().GetResult()` |
| ASP.NET Core | Yes (but wasteful) | Prefer full async |
| Background thread (`Task.Run`) | Yes | `.GetAwaiter().GetResult()` |
| ASP.NET Classic | **No** | `ConfigureAwait(false)` + block, or go async |
| WinForms/WPF UI thread | **No** | `async void` event handler |
| Library code | **No** | `ConfigureAwait(false)` everywhere |

**Rule of thumb**: If you're on a thread with a `SynchronizationContext` (UI threads, ASP.NET Classic), blocking is dangerous. In those cases, either use `ConfigureAwait(false)` carefully, use `AsyncContext.Run()`, or — best of all — propagate `async` up the call chain.
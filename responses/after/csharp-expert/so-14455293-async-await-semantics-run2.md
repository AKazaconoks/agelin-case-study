<!-- after / csharp-expert / so-14455293-async-await-semantics / run 2 -->

**Duration**: 49.3s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the answer from the C# expert:

---

## The Core Misunderstanding

**`async`/`await` does NOT automatically create background threads.** Instead, it provides a way to write asynchronous code that *looks* synchronous, allowing the calling thread to be freed up during I/O-bound operations.

---

## What's Wrong with Your Code

Your `DoSomethingAsync()` method is **not actually asynchronous**:

```csharp
async Task<int> DoSomethingAsync()
{
    // This BLOCKS the calling thread for 5 seconds!
    System.Threading.Thread.Sleep(5000);
    return 1;
}
```

`Thread.Sleep()` is a **synchronous blocking call**. Even though the method is marked `async`, it still blocks the thread that calls it. That's why `int a = 1;` isn't reached immediately — the 5-second block happens *before* `DoSomethingAsync()` even returns a `Task`.

---

## The Correct Approach

```csharp
private async void button1_Click(object sender, EventArgs e)
{
    Task<int> access = DoSomethingAsync();

    // This line IS reached immediately now!
    int a = 1;

    // The await waits for the async operation to complete
    int x = await access;
}

async Task<int> DoSomethingAsync()
{
    // Use Task.Delay instead of Thread.Sleep
    await Task.Delay(5000);
    return 1;
}
```

`Task.Delay` is truly asynchronous — it releases the calling thread while waiting, rather than sitting on it.

---

## Key Concepts

### 1. Async ≠ Background Threads
`async`/`await` is about **cooperative multitasking**, not threading. It allows a method to yield control back to the caller during waiting periods. The *same* thread can handle other work (like keeping the UI responsive) while waiting for I/O.

### 2. When Does the Thread Return?
The thread returns to the caller when it hits an `await` on an **incomplete** `Task`:

```csharp
async Task ExampleAsync()
{
    Console.WriteLine("Before await — same thread");

    await Task.Delay(1000); // Thread returns to caller here

    Console.WriteLine("After await — possibly a different thread");
}
```

### 3. Synchronous vs. Asynchronous Operations

| Blocking (bad in async code)          | Truly Async                        |
|---------------------------------------|------------------------------------|
| `Thread.Sleep()`                      | `Task.Delay()`                     |
| `File.ReadAllText()`                  | `File.ReadAllTextAsync()`          |
| `someTask.Result` or `.Wait()`        | `await someTask`                   |

---

## Important Rules

1. **`async void` is only for event handlers** — everywhere else use `async Task` or `async Task<T>`.

2. **Never block on async code** — this can cause deadlocks, especially on the UI thread:
   ```csharp
   // DON'T — can deadlock
   var result = SomeAsyncMethod().Result;

   // DO
   var result = await SomeAsyncMethod();
   ```

3. **Use `ConfigureAwait(false)` in library code** to avoid capturing the synchronization context unnecessarily:
   ```csharp
   await SomeAsyncCall().ConfigureAwait(false);
   ```

---

## Summary

- `async`/`await` enables **non-blocking asynchronous programming**, not multi-threading.
- Your code blocked because `Thread.Sleep()` is synchronous — the `async` keyword on a method doesn't change that.
- Replace `Thread.Sleep()` with `await Task.Delay()` to get truly asynchronous behavior.
- The UI thread (or any calling thread) is only freed when you `await` a genuinely asynchronous operation.
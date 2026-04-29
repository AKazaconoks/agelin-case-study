<!-- before / csharp-expert / so-14455293-async-await-semantics / run 2 -->

**Duration**: 35.1s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the expert answer:

---

The code you've shown demonstrates several common misconceptions about async/await. Let me address each of your questions and explain what's actually happening.

## Key Misconceptions

**1. "async/await spawns background threads"**
This is **not correct**. `async/await` does not automatically create background threads. It's primarily about **cooperative concurrency** and **non-blocking operations**, not parallelism.

**2. "The method must be marked as `async`"**
A method only needs to be `async` if it uses the `await` keyword inside it. Since your `button1_Click` method uses `await access`, it must be `async`.

---

## What's Actually Happening in Your Code

```csharp
private async void button1_Click(object sender, EventArgs e)
{
    Task<int> access = DoSomethingAsync();
    // ↑ This starts the method but doesn't wait for it yet

    // This line is NOT reached after 5 seconds!
    // It's reached immediately because you haven't awaited anything yet
    int a = 1;

    // THIS is where the 5-second wait happens
    // Because DoSomethingAsync uses Thread.Sleep (blocking)
    int x = await access;
}

async Task<int> DoSomethingAsync()
{
    // This is NOT executed on a background thread!
    // It runs on the same thread (UI thread) and BLOCKS it
    System.Threading.Thread.Sleep(5000); // ← This is the problem
    return 1;
}
```

## The Problem with `Thread.Sleep`

`Thread.Sleep(5000)` is a **blocking** operation. When you call it:
- It blocks the current thread (your UI thread)
- Your UI becomes unresponsive for 5 seconds
- `async/await` can't help because there's nothing to await yet

---

## The Corrected Version

```csharp
private async void button1_Click(object sender, EventArgs e)
{
    Task<int> access = DoSomethingAsync();

    // This line IS reached immediately now!
    // The UI thread is free to continue
    int a = 1;

    // This waits for the async operation to complete
    // but doesn't block the UI thread
    int x = await access;
}

async Task<int> DoSomethingAsync()
{
    // This creates a non-blocking delay
    // The thread is returned to the thread pool
    await Task.Delay(5000);
    return 1;
}
```

---

## How `async`/`await` Actually Works

1. **When you call `DoSomethingAsync()`** — it starts executing synchronously until it hits the first `await`
2. **At `await Task.Delay(5000)`** — the method yields control back to the caller, and the UI thread is freed
3. **After 5 seconds** — the continuation (`return 1;`) is scheduled to resume
4. **At `await access`** — the calling method waits for the result, but without blocking the UI thread

---

## Best Practices

1. **Avoid `async void`** except for event handlers — prefer `async Task`
2. **Use `Task.Delay` instead of `Thread.Sleep`** in async methods
3. **Use `ConfigureAwait(false)`** in library code to avoid capturing the synchronization context:
   ```csharp
   await Task.Delay(5000).ConfigureAwait(false);
   ```

---

## Summary

| | Thread.Sleep | Task.Delay |
|---|---|---|
| Blocks thread | Yes | No |
| UI stays responsive | No | Yes |
| Works with async/await | No | Yes |

`async/await` enables **non-blocking asynchronous operations**, not background threads. The corrected version using `Task.Delay` will keep your UI responsive during the 5-second wait — that is the real power of `async/await` in UI applications.
<!-- after / csharp-expert / so-14455293-async-await-semantics / run 3 -->

**Duration**: 39.7s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
## The Core Misconception

`async/await` **does not automatically spawn background threads**. It's a mechanism for managing asynchronous operations without blocking the calling thread. Your code has a common but important bug.

---

## What's Wrong in Your Code

```csharp
async Task<int> DoSomethingAsync()
{
    // This is BLOCKING the current thread for 5 seconds!
    System.Threading.Thread.Sleep(5000);
    return 1;
}
```

`Thread.Sleep()` is a **synchronous blocking call**. Even though the method is marked `async`, it blocks whatever thread is executing it for the full 5 seconds. That's why `int a = 1;` doesn't execute immediately — the thread is stuck in `Sleep()`. The `async` keyword alone does not make the work asynchronous.

---

## How async/await Actually Works

1. Calling an async method returns a `Task<T>` immediately
2. The method runs **synchronously** until it hits an `await` on an incomplete task
3. At that point, the method **yields control** back to the caller
4. The calling thread is freed to do other work
5. When the awaited operation completes, the method resumes

---

## Corrected Example

```csharp
private async void button1_Click(object sender, EventArgs e)
{
    Task<int> access = DoSomethingAsync();

    // This executes IMMEDIATELY because DoSomethingAsync()
    // yields control at its internal await Task.Delay()
    int a = 1;
    Console.WriteLine("This prints right away!");

    // Now we actually wait for the result
    int x = await access;
    Console.WriteLine($"Got result: {x}");
}

async Task<int> DoSomethingAsync()
{
    // Truly asynchronous — does not block any thread
    await Task.Delay(5000);
    return 1;
}
```

---

## Thread Involvement Summary

| Operation | Blocks Thread? | Creates New Thread? |
|-----------|:---:|:---:|
| `Thread.Sleep(5000)` | Yes | No |
| `await Task.Delay(5000)` | No | No |
| `await Task.Run(() => ...)` | No | Yes (thread pool) |

Use `Task.Run()` when you have genuinely CPU-bound work that needs to be offloaded to a thread pool thread:

```csharp
async Task<int> DoSomethingAsync()
{
    return await Task.Run(() =>
    {
        Thread.Sleep(5000); // OK to block inside Task.Run
        return 1;
    });
}
```

---

## Why the Method Must Be Marked `async`

The `async` keyword instructs the compiler to transform the method into a **state machine** capable of pausing at `await` points and resuming later. Without it, you can't use `await` inside the method — it won't compile.

---

## Best Practices

- Prefer `async Task` over `async void` (except for event handlers like `button1_Click`)
- Never use `Thread.Sleep()` in async code — use `await Task.Delay()` instead
- Pass `CancellationToken` through async call chains
- Use `ConfigureAwait(false)` in library code

```csharp
async Task<int> DoSomethingAsync(CancellationToken ct = default)
{
    await Task.Delay(5000, ct).ConfigureAwait(false);
    return 1;
}
```

The essence of `async/await`: it lets you write asynchronous code that *looks* sequential, freeing threads to handle other work while waiting on I/O — no manual thread management required.
<!-- after / csharp-expert / so-14455293-async-await-semantics / run 1 -->

**Duration**: 40.6s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the answer from the C# expert:

---

## Key Misconceptions Addressed

**1. `async` alone does NOT create a background thread**

The `async` keyword is just a compiler hint that enables the use of `await` within the method. It doesn't spawn any threads by itself. When you call an `async` method, it starts executing synchronously on the calling thread until it hits the first real `await` of an incomplete task.

**2. Why `int a = 1` takes 5 seconds to reach**

Your `DoSomethingAsync()` method runs synchronously until it completes because:
- `Thread.Sleep(5000)` blocks the current thread synchronously
- There's no real asynchronous operation to `await`
- The method doesn't yield control back to the caller until it finishes

**3. `Thread.Sleep` vs `Task.Delay` — the crucial difference**

- `Thread.Sleep(5000)` — blocks the current thread for 5 seconds (synchronous)
- `Task.Delay(5000)` — returns immediately with a `Task` that completes after 5 seconds (truly async)

**4. What `await` actually does**

When you `await` an incomplete task:
- The current method is suspended and control returns to the caller
- The calling thread is released to do other work
- When the awaited task completes, execution resumes via a continuation

**5. Why `button1_Click` needs `async`**

Only `async` methods can use the `await` keyword. The compiler transforms `await` expressions into state machine code that handles the asynchronous continuation.

**6. When to use `Task.Run`**

Use `Task.Run` for CPU-bound work you want to offload to a thread pool thread:

```csharp
// CPU-bound — use Task.Run
var result = await Task.Run(() => CalculatePrimeNumbers(1000000));

// I/O-bound — use async APIs directly, no Task.Run needed
var content = await httpClient.GetStringAsync("https://api.example.com/data");
```

---

## Corrected Code

```csharp
private async void button1_Click(object sender, EventArgs e)
{
    Task<int> access = DoSomethingAsync();

    // Reached IMMEDIATELY — DoSomethingAsync() returns a Task right away
    int a = 1;

    // The actual waiting happens here.
    // The UI thread is released during the 5-second delay.
    int x = await access;

    Console.WriteLine($"Result: {x}, a was set to: {a}");
}

async Task<int> DoSomethingAsync()
{
    // Returns immediately with an incomplete Task.
    // No thread is blocked during the wait.
    await Task.Delay(5000);
    return 1;
}
```

**Step-by-step execution:**

1. `DoSomethingAsync()` is called — returns immediately with a `Task<int>`
2. `int a = 1` executes right away (no 5-second wait)
3. At `await access`, the UI thread is released back to the message pump
4. After 5 seconds, `Task.Delay` completes and the continuation resumes
5. `x` gets the value `1`

---

**The core insight:** `async/await` is about *releasing threads during waits*, not creating background threads. The real benefit shows with I/O-bound work (HTTP calls, file reads, database queries) where the OS notifies your app when the operation completes — no .NET thread sits idle waiting. `Thread.Sleep` defeats this entirely because it blocks the thread the whole time.
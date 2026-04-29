<!-- before / csharp-expert / so-14455293-async-await-semantics / run 1 -->

**Duration**: 46.0s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the C# expert's answer:

---

## The Core Misconception

**`async`/`await` is NOT about spawning background threads.** It's about **cooperative multitasking** — allowing the current thread to be freed up while waiting for inherently asynchronous operations to complete.

---

## 1. Why `async void` on Event Handlers

`async void` is generally discouraged because:
- You can't `await` it
- Unhandled exceptions can crash your application
- No way to observe completion or errors

**Exception:** Event handlers are the one acceptable use case, because they're top-level, fire-and-forget entry points by design.

---

## 2. Why `int a = 1` is NOT Reached Immediately

The problem is in `DoSomethingAsync`:

```csharp
async Task<int> DoSomethingAsync()
{
    // THIS IS THE PROBLEM!
    System.Threading.Thread.Sleep(5000);  // Blocks the calling thread synchronously
    return 1;
}
```

`Thread.Sleep` **blocks the UI thread synchronously for 5 seconds before the method even returns a `Task`**. Marking a method `async` does not make its synchronous code run on a background thread — it only enables the use of `await` inside it. The code before the first `await` runs synchronously on the caller's thread.

---

## 3. The Correct Fix: `Task.Delay` vs `Thread.Sleep`

```csharp
private async void button1_Click(object sender, EventArgs e)
{
    Task<int> access = DoSomethingAsync();

    // Now this IS reached immediately!
    int a = 1;

    // The UI thread is freed here while waiting
    int x = await access;
}

async Task<int> DoSomethingAsync()
{
    // Task.Delay returns an incomplete Task immediately;
    // the thread is released to do other work during the wait.
    await Task.Delay(5000);
    return 1;
}
```

The critical difference:

| | `Thread.Sleep(5000)` | `await Task.Delay(5000)` |
|---|---|---|
| Blocks the thread? | Yes | No |
| UI stays responsive? | No | Yes |
| Returns a `Task` immediately? | No | Yes |

---

## 4. Visualizing What Happens

**With `Thread.Sleep` (broken):**

```
UI Thread:  [--- Sleep 5s ---][int a = 1][await ...]
```

**With `await Task.Delay` (correct):**

```
UI Thread:  [start task][int a = 1][await ...][resume after 5s]
                               ↑
                    Thread is free here — can handle
                    repaints, button clicks, etc.
```

---

## 5. When DO You Want Background Threads?

Use `Task.Run` for **CPU-bound** work (e.g. heavy computation) that would block the thread even with `async`/`await`:

```csharp
private async void button1_Click(object sender, EventArgs e)
{
    // Offloads CPU-bound work to a thread pool thread
    int result = await Task.Run(() => DoCpuIntensiveWork());
}

private int DoCpuIntensiveWork()
{
    int sum = 0;
    for (int i = 0; i < 1_000_000_000; i++) sum += i;
    return sum;
}
```

---

## Key Takeaways

1. **`async`/`await` ≠ background threads** — it enables non-blocking waiting on naturally asynchronous operations (I/O, timers, network).
2. Code in an `async` method before the first `await` **still runs synchronously on the caller's thread**.
3. **Use `Task.Delay`** (not `Thread.Sleep`) for asynchronous delays.
4. **Use `Task.Run`** only when you have CPU-bound work to move off the UI thread.
5. **`async void`** is only acceptable for event handlers.
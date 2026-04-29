<!-- after / golang-pro / golang-pro-1-unbuffered-channel-deadlock / run 3 -->

**Duration**: 77.5s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 77.51s > 60s

---
## Why Your Unbuffered Channel Deadlocks, and How the Goroutine Fix Works

### 1. What an Unbuffered Channel Is

An unbuffered channel (`make(chan int)`, capacity zero) is a **synchronous rendezvous point**. It carries no internal queue. A value can only move through it at the exact instant that one goroutine is handing it off and another goroutine is accepting it — both must be present at the same moment.

The best analogy is a **live phone call**, not a voicemail box. If you want to tell someone something, you both have to pick up the phone at the same time. There is no "leave a message" option. If you pick up and nobody answers, you wait indefinitely. If nobody ever answers, you wait forever.

A buffered channel (`make(chan int, 1)`) is the voicemail box — you can leave a message and hang up without the other person being present, because the channel has storage.

---

### 2. Why the First Example Deadlocks

```go
c := make(chan int)
c <- 1             // line A: send
fmt.Println(<-c)   // line B: receive
```

There is exactly **one goroutine** in this program: `goroutine 1`, which is `main`. Execution is strictly sequential within a single goroutine. It runs line A, then line B — never both at once.

Here is what happens step by step:

1. `main` creates an unbuffered channel `c`.
2. `main` reaches `c <- 1` (line A). Because `c` is unbuffered, this operation **blocks**. The goroutine suspends itself and waits for a receiver to show up on the other end.
3. Because `main` is now suspended at line A, it never reaches line B (`<-c`). The receiver never appears.
4. Nobody else can unblock `main`, because there are no other goroutines.
5. The program is stuck. Forever.

The crucial point: **the very goroutine that needs to receive the value is the same goroutine that is blocked trying to send it.** It is waiting for itself — which is categorically impossible to resolve.

A useful physical analogy: imagine you are alone in a room, trying to hand a baton to someone. You extend your arm and freeze in place until someone grabs it. But the only person who could grab it is you — and your hand is already committed to holding it out. You cannot simultaneously be the hand extending the baton and the hand reaching out to grab it.

---

### 3. How the Go Runtime Detects This as a Deadlock

The Go runtime tracks every goroutine and whether it is runnable or blocked. It raises `fatal error: all goroutines are asleep - deadlock!` under one specific condition:

> Every goroutine in the program is blocked, and no external event (no timer, no I/O, no system call completion) can ever unblock any of them.

After `c <- 1` suspends `goroutine 1`, the runtime looks at its entire goroutine table. It finds exactly one goroutine, blocked on a channel send. No other goroutine exists that could receive from `c`. No I/O is pending. No timer will fire.

The runtime makes a **definitive, provable determination**: this program cannot make progress. This is why the error is so specific — it names `goroutine 1 [chan send]`, telling you exactly which goroutine is stuck and on what operation.

> **Note:** the runtime can only detect *total* deadlocks (all goroutines blocked). If even one goroutine remained runnable (e.g., a background goroutine spinning in a loop), the runtime would not detect the deadlock — even if the logically important goroutines were permanently stuck.

---

### 4. Why the Goroutine Version Works

```go
c := make(chan int)
go func() {
    c <- 1
}()
fmt.Println(<-c)
```

Now there are **two goroutines**:

- `goroutine 1` (`main`): spawns the anonymous goroutine, then reaches `<-c` and **blocks waiting to receive**.
- `goroutine 2` (the anonymous func): blocks on `c <- 1`, **waiting to send**.

Both sides of the handshake exist as independent, concurrent participants. Each is waiting on the other — and what each one needs is exactly what the other is offering.

The sequence:

1. `main` calls `go func(){...}()`. This *registers* a new goroutine with the scheduler and returns immediately — it does not wait for the goroutine to run.
2. `main` continues to `fmt.Println(<-c)` and blocks, waiting for a value.
3. The scheduler picks up `goroutine 2`. It reaches `c <- 1` and finds `goroutine 1` already waiting.
4. The handshake completes: `1` moves from `goroutine 2` to `goroutine 1` atomically through the channel.
5. Both goroutines unblock. `goroutine 1` prints `1`.

---

### 5. The Scheduler's Role

Go uses an **M:N cooperative/preemptive scheduler**: M goroutines multiplexed onto N OS threads (`GOMAXPROCS` threads, defaulting to the number of CPU cores).

When a goroutine performs a blocking channel operation, it does **not** block its OS thread. Instead:

1. The goroutine is moved to a **wait queue** inside the channel's internal data structure (`hchan` in the runtime).
2. The OS thread is released back to the scheduler, which picks up another runnable goroutine.
3. When the matching send/receive arrives, the runtime finds the waiting goroutine, copies the value directly between the two parties, marks the waiter as runnable, and returns it to the run queue.

This is what makes the two-goroutine version safe: when `goroutine 1` blocks on `<-c`, the scheduler runs `goroutine 2` on the same thread. `goroutine 2` reaches `c <- 1`, finds `goroutine 1` waiting in the channel's receiver queue, completes the transfer, and wakes it up.

The scheduler makes "two goroutines waiting on each other" productive. One goroutine waiting on itself is structurally unresolvable regardless of any scheduler.

---

### 6. Contrast: Buffered Channel as a Secondary Illustration

```go
c := make(chan int, 1)  // capacity 1
c <- 1                  // does NOT block — value goes into the buffer
fmt.Println(<-c)        // reads from the buffer
```

A buffered channel with capacity 1 works in a single goroutine because the sender does not need a receiver present — it drops the value into an internal queue and continues.

| Channel type | Send blocks until... | Receive blocks until... |
|---|---|---|
| Unbuffered `make(chan int)` | A receiver is simultaneously present | A sender is simultaneously present |
| Buffered, not full `make(chan int, 1)` | The buffer is full | There is a value in the buffer |

The buffered channel decouples the timing of the two sides. The unbuffered channel enforces that they coincide. This is not a bug — it is the entire point of unbuffered channels. They are used *precisely because* you want to know that the other side has received your value before you move on, giving you a synchronization guarantee buffered channels do not provide.

---

### Summary

The deadlock in the first example is the correct, expected consequence of one goroutine trying to use a zero-capacity synchronization primitive to communicate with itself. The goroutine fix works because it creates a second independent participant — and a rendezvous requires exactly two. The buffered channel fix works for a different reason: it eliminates the requirement for simultaneous presence entirely.
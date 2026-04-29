<!-- after / golang-pro / golang-pro-1-unbuffered-channel-deadlock / run 2 -->

**Duration**: 73.2s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 73.22s > 60s

---
Here is the deep explanation from the golang-pro agent:

---

## Unbuffered Channels, the Go Scheduler, and Deadlock Detection

---

### 1. What an Unbuffered Channel Is

`make(chan int)` creates an unbuffered channel. The word "unbuffered" is the entire story: there is zero capacity to hold a value in transit. The channel is not a queue — it is a **synchronization point**, a rendezvous.

The contract of an unbuffered channel is:

> A send (`c <- v`) will block the sending goroutine until another goroutine is ready to receive (`<-c`). A receive will block the receiving goroutine until another goroutine is ready to send. **Both sides must arrive at the channel simultaneously** for the handoff to complete.

This is the **CSP rendezvous model** (Communicating Sequential Processes, the academic theory Go channels are based on). The value goes directly from the sender's stack frame into the receiver's — no intermediate buffer, no storage. Transfer happens *through* synchronization.

Contrast this with `make(chan int, 1)` — a buffered channel. A send into it deposits the value into an internal ring buffer and returns immediately, as long as the buffer is not full. The sender does not need to wait for a receiver.

---

### 2. Why `c <- 1` Deadlocks in the Single-Goroutine Case

```go
func main() {
    c := make(chan int)
    c <- 1           // line 7
    fmt.Println(<-c) // line 8 — never reached
}
```

At the moment `c <- 1` executes, the entire program consists of exactly one goroutine: `main`. The runtime evaluates the send:

1. Is there a goroutine already blocked waiting to receive on `c`? **No.**
2. Is there buffer space in `c`? **No** (unbuffered, capacity = 0).

Neither condition is satisfied, so the runtime **parks goroutine 1**. Parking means: the goroutine's state is set to waiting, its stack is preserved, and it is removed from the run queue. Control returns to the Go scheduler.

The scheduler looks for any other goroutine to run. There are **none**. The entire run queue is empty. Every goroutine in the program — all one of them — is waiting. This is the definition of a deadlock.

Note: `line 8` is syntactically present but logically unreachable. The runtime does not perform static flow analysis at runtime. It operates goroutine by goroutine, instruction by instruction. At the moment of the send, there is no receiver to pair with, so the sender is parked. The runtime has no way to un-park it.

---

### 3. How the Go Runtime Detects the Deadlock

The runtime's deadlock detector checks a single global invariant:

> If **every goroutine** in the program is blocked, and no goroutine can ever become unblocked by a mechanism external to the Go runtime (network poller, timer, C callback), then the program is deadlocked.

When the scheduler tries to find work and finds none, it checks whether any goroutine could be woken by an external event. If not, it calls `throw("all goroutines are asleep - deadlock!")`.

The error message `goroutine 1 [chan send]` is the runtime printing the goroutine's `waitreason`, recorded when it was parked (stored as a `waitreason` enum in the internal `g` struct).

One subtlety: if any goroutine is blocked on a **network socket** managed by Go's async network poller, the deadlock detector will **not** fire, even if all other goroutines are blocked on channels — because the network goroutine could theoretically be woken by an external event.

---

### 4. Why Wrapping the Send in a Goroutine Resolves It

```go
func main() {
    c := make(chan int)
    go func() {
        c <- 1
    }()
    fmt.Println(<-c)
}
```

The `go` statement does not execute the function. It **schedules** a new goroutine to execute the function concurrently. After `go func(){...}()` returns, the program now has two goroutines:

- **Goroutine 1**: `main`, about to execute `fmt.Println(<-c)`
- **Goroutine 2**: the anonymous function, scheduled to execute `c <- 1`

Two scheduling cases arise, and **both work**:

**Case A — Goroutine 2 runs first.** It executes `c <- 1`, finds no receiver, and parks itself on the channel's send queue. Then goroutine 1 executes `<-c`, finds goroutine 2 parked, and the rendezvous completes: the value `1` is copied directly from goroutine 2's stack into goroutine 1's expression result. Goroutine 2 is un-parked and terminates.

**Case B — Goroutine 1 runs first.** It executes `<-c`, finds no sender, and parks itself on the channel's receive queue. Then goroutine 2 executes `c <- 1`, finds goroutine 1 parked, and the rendezvous completes symmetrically.

In both cases the rendezvous succeeds because there are **two goroutines**. The "all goroutines asleep" invariant can never be satisfied: when one blocks on the channel, the other is still runnable and will perform the complementary operation.

---

### 5. Buffered vs. Unbuffered — The Structural Difference

| Property | Unbuffered `make(chan int)` | Buffered `make(chan int, N)` |
|---|---|---|
| Capacity | 0 | N |
| Send blocks when | No receiver is ready | Buffer is full |
| Receive blocks when | No sender is ready | Buffer is empty |
| Synchronization | Strict rendezvous — both sides meet at the same instant | Loose — sender and receiver can be temporally decoupled |

If the example used `make(chan int, 1)`, the single-goroutine version would work fine:

```go
c := make(chan int, 1)
c <- 1           // deposits into buffer, returns immediately
fmt.Println(<-c) // retrieves from buffer, returns immediately
```

No deadlock — the send doesn't require a receiver to be present right now. But you trade away the strong synchronization guarantee: with an unbuffered channel, if a send returned, you *know* a goroutine executed a receive at that exact moment, not some later time. That's why unbuffered channels are the right tool when you want a channel as a **signal** (e.g. `done := make(chan struct{})`) rather than as a data pipeline.

---

### Summary of the Causal Chain

1. `make(chan int)` creates a zero-capacity synchronization point.
2. `c <- 1` in `main` requires a receiver to be simultaneously present. None exists.
3. The runtime parks goroutine 1 (the only goroutine) on the channel's send queue.
4. The scheduler finds no runnable goroutines and no external wake sources.
5. The deadlock detector fires: `fatal error: all goroutines are asleep - deadlock!`
6. The `go func(){c <- 1}()` fix introduces a second goroutine, ensuring that when one side blocks on the channel, the other side is still schedulable and will eventually perform the complementary operation — satisfying the rendezvous contract.
<!-- after / golang-pro / golang-pro-1-unbuffered-channel-deadlock / run 1 -->

**Duration**: 77.7s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 77.70s > 60s

---
## Why Unbuffered Channels Deadlock Without a Goroutine — and How to Reason About It

---

### 1. The Mental Model: Channels as Rendezvous Points

An unbuffered channel (`make(chan int)`, no second argument) is **not a mailbox**. It is a **rendezvous point** — a handshake between exactly two goroutines, one sending and one receiving, that must arrive *simultaneously*.

Think of it like a relay baton pass: the runner handing the baton cannot let go until another runner's hand is already reaching for it. Neither runner can complete the exchange alone.

> A send on an unbuffered channel blocks until a receiver is ready. A receive blocks until a sender is ready. Neither side makes progress without the other.

---

### 2. Why the First Program Deadlocks

```go
func main() {
    c := make(chan int)
    c <- 1           // line A — blocks forever
    fmt.Println(<-c) // line B — never reached
}
```

Walk through this with the runtime's eyes:

**Before line A:** exactly one goroutine is alive — `goroutine 1` (main).

**At line A:** `goroutine 1` tries to send `1` into `c`. Because `c` is unbuffered, it **suspends itself** and waits for a receiver.

**Now survey all goroutines:**
- `goroutine 1`: blocked on send, waiting for a receiver.

That's the entire list. There is nobody left who could ever reach line B. The only goroutine that could receive is the same one stuck on the send. **You cannot rendezvous with yourself.**

Go's scheduler has a built-in deadlock detector: if *every* goroutine is blocked with no possibility of external wakeup, the program can never make progress again — a provably terminal state. The runtime panics immediately rather than hanging silently.

---

### 3. Why the Goroutine Fixes It

```go
func main() {
    c := make(chan int)
    go func() {
        c <- 1  // goroutine 2
    }()
    fmt.Println(<-c) // goroutine 1
}
```

`go func(){...}()` schedules a **second goroutine**. Now there are two participants:

- `goroutine 2` wants to **send** to `c`
- `goroutine 1` wants to **receive** from `c`

The scheduler pairs them. The rendezvous happens. Both sides unblock, `1` is transferred, and the program proceeds.

The scheduling order doesn't matter — whichever arrives first simply waits for the other. The key insight: **the send and receive now live in separate goroutines, so each can block independently while the other continues.**

---

### 4. Buffered Channels: A Different Contract

```go
c := make(chan int, 1) // capacity 1
c <- 1                 // does NOT block — slots are available
fmt.Println(<-c)       // drains the slot
```

A buffered channel has an internal queue. The send contract changes:

> A send blocks only when the buffer is **full**. If there is a free slot, the send completes immediately without waiting for a receiver.

With capacity 1, `c <- 1` deposits the value and `goroutine 1` continues straight to the receive. No second goroutine needed — but this is a **different semantic**:

| | Unbuffered | Buffered |
|---|---|---|
| Send blocks when... | no receiver ready | buffer full |
| Coupling | synchronous handshake | async queue |
| Guarantee | sender knows receiver has the value *right now* | sender knows value was queued |

Choose based on what you need: **unbuffered** for synchronization ("the other side is ready now"), **buffered** for decoupling producer/consumer pace.

---

### 5. The Go Memory Model: Happens-Before

The [Go Memory Model](https://go.dev/ref/mem) makes this precise:

> For an **unbuffered** channel: the *completion of the receive* happens-before the *completion of the send*.

This is stronger than it looks. The receiver being ready is what *allows* the send to complete. Both sides are synchronized at the same instant in the happens-before order — meaning any memory writes done by the sender before `c <- 1` are guaranteed visible to the receiver after `<-c` returns.

Channels carry **both data and synchronization guarantees** in one operation. This is why they're the idiomatic way to coordinate goroutines in Go.

---

### 6. The Mental Checklist

When you write a channel operation, ask yourself:

1. **Is there a goroutine on each side?** An unbuffered op on side X blocks until side Y is present. If a single goroutine is doing both, it will block forever.
2. **Can the blocked goroutine ever be unblocked?** If nothing else will ever send/receive, the block is permanent — the runtime will detect and panic.
3. **Do I want synchronous handoff or async queuing?** Unbuffered = handshake. Buffered = queue.
4. **What happens-before guarantees do I need?** Unbuffered channels give the strongest synchronization guarantee.

The deadlock in the original code is not a Go bug — it's the runtime correctly identifying that the program has written itself into a corner where no forward progress is possible. The `go` keyword creates the second participant the rendezvous requires.
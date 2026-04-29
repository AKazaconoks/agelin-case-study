<!-- before / golang-pro / golang-pro-1-unbuffered-channel-deadlock / run 3 -->

**Duration**: 73.4s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 73.42s > 60s

---
Here is the golang-pro agent's deep explanation:

---

# Go Channel Deadlock: A Deep Conceptual Explanation

---

## 1. What Is an Unbuffered Channel?

An unbuffered channel, created with `make(chan int)` (no capacity argument, or capacity of 0), is a **synchronous communication primitive**. It has zero internal storage. It cannot hold a value on its own.

This leads to what the Go memory model calls **rendezvous semantics**: a send and a receive on the same unbuffered channel must happen at the same time, in two different goroutines. Neither side can proceed alone. The send blocks until a receiver is ready. The receive blocks until a sender is ready. Only when both are present simultaneously does the transfer happen and both sides unblock.

Think of it like a hand-off between two people. You cannot put a package on the table and walk away. You must stand there holding it until someone else walks up to take it directly from your hands. Equally, the receiver cannot stand there waiting unless someone is already approaching to hand something over.

This is the fundamental contract of an unbuffered channel: **the send and receive must rendezvous**.

---

## 2. Why the Broken Code Deadlocks

The entire program starts with exactly **one goroutine**: `goroutine 1`, which is `main()`.

**Step 1: `c := make(chan int)`**
An unbuffered channel is created. It has capacity 0 and holds nothing.

**Step 2: `c <- 1`**
`goroutine 1` attempts to send `1` into `c`. Because `c` is unbuffered, the send can only complete if another goroutine is simultaneously waiting to receive. The Go runtime looks around: is any other goroutine blocked on `<-c` right now? No. There is only one goroutine and it is the one doing the sending. So the send **blocks**. `goroutine 1` is now suspended, waiting for a receiver to appear.

**Step 3: `fmt.Println(<-c)`**
This line is **never reached**. `goroutine 1` is frozen at the send. Execution cannot advance past a blocking operation.

The key insight: a beginner's intuition might be "the receive on the next line will unblock the send." But Go is not declarative. Lines execute sequentially in the same goroutine. The receive can only run if the send completes. The send can only complete if the receive is already waiting. It is a circular dependency that can never resolve within a single goroutine.

---

## 3. Why the Goroutine Fix Works

```go
func main() {
    c := make(chan int)
    go func() {
        c <- 1   // goroutine 2
    }()
    fmt.Println(<-c) // goroutine 1
}
```

**Step 1:** Channel created.

**Step 2: `go func() { c <- 1 }()`**
The `go` keyword does not execute the body immediately. It schedules a new **goroutine 2** to run concurrently. `goroutine 1` continues to the next line without waiting.

**Step 3: `fmt.Println(<-c)` (goroutine 1)**
`goroutine 1` reaches `<-c` and blocks, waiting for a sender.

**Step 4: The rendezvous**
The scheduler now has two goroutines:
- `goroutine 1`: blocked on receive (`<-c`)
- `goroutine 2`: ready to send (`c <- 1`)

It runs `goroutine 2`. It finds `goroutine 1` is already waiting to receive. The rendezvous condition is met. The value `1` transfers directly between them. Both goroutines unblock.

The fix works because the two operations are now in two **separate goroutines** that can be scheduled independently. The `go` keyword is the escape hatch from sequential execution — it creates the second participant that the rendezvous requires.

---

## 4. How the Go Runtime Detects the Deadlock

The runtime maintains a count of goroutines that are runnable/running versus parked (blocked). The detection rule is precise:

> **If the number of runnable/running goroutines drops to zero but blocked goroutines still exist, the program can never make progress — the runtime panics with `fatal error: all goroutines are asleep - deadlock!`**

In the broken code, `goroutine 1` blocks on the send and enters a `chan send` waiting state. The scheduler finds zero runnable goroutines. Since nothing can ever unblock `goroutine 1`, the runtime terminates immediately.

Important caveat: this is **whole-program deadlock detection** only. It fires when every single goroutine is asleep simultaneously. If even one goroutine were still running, no panic would occur — the runtime does not detect partial deadlocks.

---

## 5. Contrast With a Buffered Channel

```go
func main() {
    c := make(chan int, 1) // capacity 1
    c <- 1                 // does NOT block — value goes into buffer
    fmt.Println(<-c)       // receives from buffer
}
```

A buffered channel with capacity `N` has internal storage for `N` values. **A send blocks only when the buffer is full.** A receive blocks only when the buffer is empty.

With `make(chan int, 1)`, the send deposits `1` into the buffer without blocking, then the receive pulls it out — all in one goroutine, no deadlock.

| Channel type | Send blocks when... | Receive blocks when... | Requires 2 simultaneous goroutines? |
|---|---|---|---|
| `make(chan int)` | no receiver ready | no sender ready | **Always** |
| `make(chan int, 1)` | buffer full | buffer empty | Only at capacity/empty |

The buffered channel decouples sender and receiver in time. But it weakens the guarantee: when a send completes on a buffered channel, you only know the value entered the buffer — you don't know a receiver has taken it yet. The unbuffered channel gives a **stronger synchronization guarantee**: when the send returns, you know the receiver already has the value. That's precisely why unbuffered channels are preferred for goroutine coordination and signaling.

---

## Summary

The deadlock arises from trying to use a **two-party synchronization primitive** with only **one party**. An unbuffered channel requires a sender and a receiver to meet simultaneously. Sequential code in a single goroutine can never provide both sides at once. The `go` keyword creates a second goroutine — the second party — making the rendezvous possible.
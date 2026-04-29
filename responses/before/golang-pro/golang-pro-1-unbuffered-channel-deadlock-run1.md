<!-- before / golang-pro / golang-pro-1-unbuffered-channel-deadlock / run 1 -->

**Duration**: 82.4s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 82.44s > 60s

---
Here is the golang-pro agent's full answer:

---

## 1. What an Unbuffered Channel Is — The Synchronization Contract

A channel in Go is a communication primitive. An **unbuffered channel** (created with `make(chan int)`, no second argument) has a very specific and strict contract:

> **A send and a receive on an unbuffered channel must happen at the same time, in two different goroutines.**

This is not just an implementation detail — it is the *definition* of an unbuffered channel. This is often described as a **rendezvous**: both parties must show up at the channel simultaneously. The first one to arrive waits for the other. Only when both are present does the value transfer happen and both goroutines proceed.

There is no internal buffer, no "mailbox", no place to stash the value and come back later. The value travels directly from sender to receiver, hand-to-hand, at the same instant.

---

## 2. Why `c <- 1` Blocks — Step-by-Step Execution Trace

```go
func main() {
    c := make(chan int)  // Step 1
    c <- 1              // Step 2
    fmt.Println(<-c)    // Step 3 (never reached)
}
```

**Step 1:** `make(chan int)` creates an unbuffered channel. The entire program has exactly one goroutine: `goroutine 1`, which is `main`.

**Step 2:** The program hits `c <- 1`. Per the contract, this send can only complete when another goroutine is simultaneously ready to receive from `c`. The runtime looks around — is any other goroutine waiting to receive on `c`? No. There is only one goroutine in the entire program, and it is the one trying to send.

So `goroutine 1` **blocks**. It parks itself and waits. Execution does not continue past `c <- 1`.

**Step 3:** `fmt.Println(<-c)` is never reached. The goroutine that would eventually execute the receive is the same goroutine that is currently blocked on the send. It cannot receive because it is already stuck. The program is now completely frozen.

---

## 3. The Deadlock Detection — What "All Goroutines Are Asleep" Actually Means

The Go runtime continuously tracks the state of every goroutine: running, runnable (ready but waiting for CPU), or blocked (waiting for a channel, mutex, timer, etc.).

When the scheduler finds that **every single goroutine in the program is in a blocked state with no possibility of becoming unblocked**, it knows the program can never make forward progress. This is the formal definition of a deadlock.

```
fatal error: all goroutines are asleep - deadlock!
```

"Asleep" means blocked, waiting for something. The runtime is saying: "Every goroutine is waiting for something, but nothing can ever provide that something, because nothing is running."

In the broken example there is only one goroutine. It is blocked on a channel send. The only thing that could unblock it is a receive on that same channel, but there are no other goroutines to perform that receive. The runtime detects this immediately and crashes the program rather than letting it hang silently forever.

The goroutine dump tells you everything:

```
goroutine 1 [chan send]:
main.main()
    .../65.go:8 +0x52
```

`[chan send]` is the blocked state. Line 8 is `c <- 1`.

---

## 4. Why a Goroutine Fixes It — Step-by-Step Execution Trace

```go
func main() {
    c := make(chan int)        // Step 1

    go func() {               // Step 2
        c <- 1                // Step 4 (executes concurrently)
    }()

    fmt.Println(<-c)          // Step 3
}
```

**Step 1:** One goroutine (`goroutine 1`, main), one unbuffered channel.

**Step 2:** `go func(){...}()` spawns `goroutine 2`. Crucially, `go` does **not** wait for the function to run — it schedules it and returns immediately. Now there are two goroutines.

**Step 3:** `goroutine 1` hits `<-c`. It blocks, parks itself, and waits for a sender.

**Step 4:** The scheduler runs `goroutine 2`. It hits `c <- 1`. At this moment, there **is** a goroutine waiting to receive on `c` — `goroutine 1`. The rendezvous condition is satisfied. The value `1` transfers hand-to-hand. Both goroutines are unblocked simultaneously.

The key insight: **separation in time does not matter; separation in goroutines is what matters.** The send and receive still happen at the same logical instant (the rendezvous), but they are now in two different goroutines, which is exactly what the contract requires.

Note: the ordering could be reversed — `goroutine 2` might execute first and block on the send, then `goroutine 1` executes its receive and they meet. Either ordering works; the channel does not care which side arrives first.

---

## 5. Buffered Channels — The Contrasting Alternative

```go
func main() {
    c := make(chan int, 1)  // buffered, capacity 1
    c <- 1                  // does NOT block — value goes into the buffer
    fmt.Println(<-c)        // receives from the buffer
}
```

`make(chan int, 1)` creates a channel with an internal buffer. The send contract changes:

> A send on a buffered channel blocks only when the buffer is **full**. A receive blocks only when the buffer is **empty**.

`c <- 1` succeeds immediately because there is room in the buffer. This is not a rendezvous — it is closer to a mailbox: you can drop a letter in without waiting for the recipient to be standing there.

**Important distinction:** The goroutine-based fix preserves the synchronous rendezvous semantics. The buffered-channel fix changes the semantics entirely — the sender no longer waits for the receiver at all. In real programs these two choices have very different implications for how you reason about ordering and coordination.

---

## Summary

| Concept | What it means |
|---|---|
| Unbuffered channel | Send and receive must happen simultaneously, in different goroutines |
| Blocking | A goroutine pauses and waits; it cannot proceed until the condition is met |
| Deadlock detection | The runtime sees all goroutines blocked with no way to unblock; crashes rather than hanging |
| Goroutine fix | Creates a second goroutine so both sides of the rendezvous can exist independently |
| Buffered channel | Adds an internal queue; sender does not block until queue is full |

**The fundamental lesson:** channels are designed for communication *between* goroutines. An unbuffered channel used within a single goroutine is a logical contradiction — you cannot be both the sender and the receiver at the same time. The goroutine is not an optional wrapper; it is what makes the channel's contract satisfiable.
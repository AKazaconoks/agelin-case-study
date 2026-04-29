<!-- before / node-specialist / so-5266152-how-to-exit-node / run 1 -->

**Duration**: 23.5s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the answer from the node-specialist agent:

---

There are several ways to terminate a Node.js process:

**Programmatic termination**

The standard method is `process.exit()`:

```js
process.exit();      // exit with code 0 (success)
process.exit(0);     // explicit success
process.exit(1);     // exit with a non-zero code (failure/error)
```

The exit code matters for shell scripting and process managers — `0` means success, any non-zero value signals an error.

**Throwing an uncaught error**

An unhandled exception will also terminate the process (exit code `1`):

```js
throw new Error('Fatal error');
```

**Sending a signal programmatically**

```js
process.kill(process.pid, 'SIGTERM'); // graceful shutdown signal
process.kill(process.pid, 'SIGKILL'); // forceful, immediate kill
```

**From the CLI / terminal**

| Action | Shortcut/Command |
|---|---|
| Graceful interrupt | `Ctrl + C` (sends `SIGINT`) |
| Kill by PID | `kill <pid>` (sends `SIGTERM`) |
| Force kill by PID | `kill -9 <pid>` (sends `SIGKILL`) |

**Important: `process.exit()` vs natural termination**

`process.exit()` forcefully stops the event loop immediately, bypassing pending async operations. For graceful shutdown, the preferred pattern is to stop accepting new work and let the event loop drain:

```js
process.on('SIGTERM', () => {
  server.close(() => {
    // close DB connections, flush logs, etc.
    process.exit(0);
  });
});
```

**TL;DR:** The canonical command is `process.exit()` from code, and `Ctrl + C` from the terminal.
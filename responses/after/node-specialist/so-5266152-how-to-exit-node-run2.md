<!-- after / node-specialist / so-5266152-how-to-exit-node / run 2 -->

**Duration**: 22.2s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the answer from the node-specialist agent:

---

## Terminating a Node.js Process

The primary command is:

```js
process.exit(code)
```

`code` is an optional integer. `0` means success (the default), any non-zero value signals an error.

```js
process.exit();    // exits with code 0 (success)
process.exit(0);   // same as above
process.exit(1);   // exits with a failure code
```

---

### All common ways to exit

| Method | When to use |
|---|---|
| `process.exit(code)` | Immediate, unconditional termination |
| `process.exitCode = 1` | Set a non-zero code, let the event loop drain naturally |
| `process.kill(process.pid, 'SIGTERM')` | Send a signal to yourself (allows graceful-shutdown handlers to run) |
| Let the event loop empty | The normal, preferred way — Node exits on its own when there is nothing left to do |

---

### Key details

**`process.exit()` is abrupt.** It does not wait for async operations, pending I/O, or `setTimeout`/`setInterval` callbacks to finish. Open streams may not be fully flushed.

**Prefer setting `process.exitCode`** when you want to signal failure but still let the process wind down cleanly:

```js
process.exitCode = 1;
// Node will exit with code 1 once the event loop is empty
```

**For graceful shutdown**, listen for signals:

```js
process.on('SIGTERM', () => {
  shutdown().then(() => process.exit(0));
});
```

In production servers, the recommended pattern is to handle `SIGTERM` and `SIGINT` for graceful shutdown rather than calling `process.exit()` directly mid-request.
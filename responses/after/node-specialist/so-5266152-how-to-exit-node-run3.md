<!-- after / node-specialist / so-5266152-how-to-exit-node / run 3 -->

**Duration**: 20.7s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
## Exiting a Node.js Process

**Primary command:**

```js
process.exit();
```

**With an exit code:**

```js
process.exit(0); // success (default)
process.exit(1); // general failure
```

Exit codes follow Unix convention: `0` = success, any non-zero value = failure.

**Variants worth knowing:**

```js
// Set a non-zero exit code without forcing immediate termination
process.exitCode = 1;

// Throw an unhandled error (exits with code 1, prints a stack trace)
throw new Error("fatal");
```

**Key distinction:**
- `process.exit(code)` terminates **immediately** — it does not wait for async operations, pending I/O, or timers to finish.
- Setting `process.exitCode` and letting the event loop drain naturally is the cleaner approach for graceful shutdown, as it allows open file handles and DB connections to close properly.
- In production servers, handle `SIGTERM` with a graceful drain rather than calling `process.exit()` mid-request.
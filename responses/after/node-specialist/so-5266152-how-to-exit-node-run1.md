<!-- after / node-specialist / so-5266152-how-to-exit-node / run 1 -->

**Duration**: 19.2s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the answer from the node-specialist agent:

---

## Exiting a Node.js Process

### Programmatic (in code)

```js
process.exit(0);  // 0 = success
process.exit(1);  // non-zero = failure/error
```

`process.exit(code)` is the standard way to terminate immediately. The exit code is surfaced to the parent shell (`$?` on Unix).

### REPL (interactive `node` session)

```
.exit
```

Or press `Ctrl+C` twice, or `Ctrl+D` once (sends EOF).

### From the terminal (signal)

```bash
kill <pid>       # sends SIGTERM — graceful by default
kill -9 <pid>    # sends SIGKILL — immediate, cannot be caught
```

---

**Key distinctions:**

- `process.exit()` runs no further async code and does not wait for pending I/O — open handles are abandoned.
- For a **graceful shutdown**, close servers and drain connections first, then call `process.exit()` — or let the event loop drain naturally (Node exits on its own with code `0` when all handles close).
- `process.exitCode = 1` sets the exit code as a property; Node uses it when the event loop empties, without forcing an immediate stop — useful for signalling failure without cutting off in-flight work.
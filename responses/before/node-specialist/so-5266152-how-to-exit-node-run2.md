<!-- before / node-specialist / so-5266152-how-to-exit-node / run 2 -->

**Duration**: 25.5s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the answer from the node-specialist agent:

---

There are several ways to terminate a Node.js process:

**1. The standard programmatic exit**

```js
process.exit();        // exits with code 0 (success) by default
process.exit(0);       // explicit success
process.exit(1);       // non-zero = failure/error
```

`process.exit()` is the primary method. The exit code matters for shell scripting and CI — zero means success, anything else signals an error.

**2. From the Node.js REPL (interactive shell)**

```
.exit
```

Or press `Ctrl + D` (sends EOF) or `Ctrl + C` twice.

**3. Letting the process exit naturally**

Node.js exits on its own when the event loop has nothing left to do — no pending timers, active server listeners, or unresolved callbacks. This is the preferred approach for scripts.

**4. Signal-based exit**

```js
process.kill(process.pid, 'SIGTERM');  // graceful termination
process.kill(process.pid, 'SIGINT');   // interrupt (like Ctrl+C)
```

**5. Abort immediately (for debugging)**

```js
process.abort(); // exits and generates a core dump
```

**Best practice:** Prefer letting the event loop drain naturally or using signal handlers for graceful shutdown. `process.exit()` is abrupt — it does not wait for pending async I/O, database writes, etc. For servers, the standard pattern is:

```js
process.on('SIGTERM', async () => {
  await server.close();
  await db.disconnect();
  process.exit(0);
});
```

| Method | Context | Notes |
|---|---|---|
| `process.exit(code)` | Code | Immediate, skips pending async |
| `.exit` or `Ctrl+D` | REPL | Interactive shell only |
| Natural event loop drain | Scripts/servers | Preferred |
| `process.kill(pid, signal)` | Code | Signal-based, supports graceful handling |
| `process.abort()` | Debugging | Generates a core dump |
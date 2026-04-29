<!-- before / node-specialist / so-5266152-how-to-exit-node / run 3 -->

**Duration**: 15.6s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here's the answer from the node-specialist agent:

---

The primary command to terminate a Node.js process is:

```js
process.exit();
```

**With an exit code:**

```js
process.exit(0); // success (default)
process.exit(1); // failure / abnormal exit
```

Exit codes follow Unix conventions — `0` means success, any non-zero value signals an error or specific failure condition.

**Key points:**

- `process.exit()` forces immediate termination, bypassing any pending async operations or I/O events still in the event loop.
- If you want to allow the process to finish its pending work first (graceful shutdown), set `process.exitCode` instead and let the event loop drain naturally:

```js
process.exitCode = 1; // process will exit with code 1 once event loop is empty
```

- In an interactive Node.js REPL session, you can also press `Ctrl+C` twice, or type `.exit`.

**Listening for exit events** (useful for cleanup):

```js
process.on('exit', (code) => {
  console.log(`Process exiting with code: ${code}`);
});
```

Note: within the `exit` event handler, only synchronous code runs — async operations will not complete.
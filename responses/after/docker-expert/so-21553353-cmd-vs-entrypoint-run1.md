<!-- after / docker-expert / so-21553353-cmd-vs-entrypoint / run 1 -->

**Duration**: 36.4s
**Strict pass**: false
**Timed out**: false
**Failure reason**: assertion failed

---
## `CMD` vs `ENTRYPOINT` in Docker

The key difference lies in **overridability** and **role**:

---

### Conceptual Difference

**CMD** provides *default* arguments that are completely replaced by `docker run` arguments. Think: "what runs if the user doesn't specify anything."

**ENTRYPOINT** defines the *fixed* executable that always runs. `docker run` arguments are appended to it, not substituting it. Think: "this container IS this program."

---

### How `docker run` Arguments Affect Each

**CMD only:**
```dockerfile
CMD ["python", "app.py", "--help"]
```
- `docker run myimage` → `python app.py --help`
- `docker run myimage ls -la` → `ls -la` *(CMD is entirely replaced)*

**ENTRYPOINT only:**
```dockerfile
ENTRYPOINT ["python", "app.py"]
```
- `docker run myimage` → `python app.py`
- `docker run myimage --verbose` → `python app.py --verbose` *(appended)*

---

### How They Interact When Both Are Specified

CMD becomes default arguments to ENTRYPOINT; `docker run` args replace CMD but still get passed to ENTRYPOINT:

```dockerfile
ENTRYPOINT ["python", "app.py"]
CMD ["--help"]
```
- `docker run myimage` → `python app.py --help`
- `docker run myimage --verbose` → `python app.py --verbose`

---

### Shell Form vs Exec Form

Always prefer **exec form** `["cmd", "arg"]` over shell form `cmd arg`:

| | Exec Form | Shell Form |
|---|---|---|
| Syntax | `["executable", "arg"]` | `executable arg` |
| Signal handling | Correct (PID 1 is your process) | Broken (shell is PID 1) |
| ENTRYPOINT + CMD combo | Works | ENTRYPOINT ignores CMD entirely |

---

### Cheat Sheet

| Scenario | Use | Example |
|---|---|---|
| General-purpose base image | `CMD` only | `CMD ["bash"]` |
| Dedicated app container | `ENTRYPOINT` only | `ENTRYPOINT ["nginx"]` |
| App with configurable defaults | **Both** | `ENTRYPOINT ["./app"]` + `CMD ["--config", "prod.yml"]` |
| Tool/utility wrapper | `ENTRYPOINT` only | `ENTRYPOINT ["git"]` |

**Rules of thumb:**
- Want users to run *different* commands? → `CMD`
- Want container to *always* run your program? → `ENTRYPOINT`
- Want your program with overridable defaults? → Use **both**
- Always use exec form `["cmd", "arg"]` over shell form
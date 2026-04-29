<!-- before / cpp-expert / so-1642028-arrow-arrow-operator / run 1 -->

**Duration**: 45.5s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
## What's Actually Happening

`-->` is **not** a real operator. The compiler tokenizes `x --> 0` as:

```cpp
x-- > 0
```

Two separate tokens: the **post-decrement** operator `--` and the **greater-than** comparison `>`. The comment `// x goes to 0` is just a fun (and accurate) description of the loop's behavior, not documentation of a real operator.

---

## Why the Output is `9 8 7 6 5 4 3 2 1 0`

Post-decrement returns the *old* value before decrementing. So each iteration of:

```cpp
while (x-- > 0)
```

1. Evaluates `x` (old value) against `0`
2. Decrements `x`
3. Prints the already-decremented `x`

| Check | Old `x` | Condition | New `x` | Printed |
|-------|---------|-----------|---------|---------|
| 1 | 10 | `10 > 0` ✓ | 9 | 9 |
| 2 | 9 | `9 > 0` ✓ | 8 | 8 |
| ... | | | | |
| 10 | 1 | `1 > 0` ✓ | 0 | 0 |
| 11 | 0 | `0 > 0` ✗ | — | loop exits |

---

## Why the Lexer Produces `-- >` and not Something Else

The C and C++ standards mandate the **"maximal munch" rule** (C11 §6.4, C++20 §5.4 [lex.pptoken]): the lexer always grabs the **longest valid token** it can form. Seeing `--`, it commits to that before considering `>`, yielding `-- >` not `- ->`.

---

## Related "Joke Operators"

Once you see the trick, the whole family makes sense:

```cpp
while (0 <-- x)   // "0 comes from x": same countdown, mirrored
x =+ 1;           // x = (+1), not x += 1
x =- 1;           // x = (-1), not x -= 1
```

---

## Bottom Line

It's valid, standards-compliant C and C++, but purely a typographical illusion created by spacing. Avoid it in production code — write `while (x-- > 0)` with the space to make the actual tokens obvious, or better yet use a plain `for` loop.
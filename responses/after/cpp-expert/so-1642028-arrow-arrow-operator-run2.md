<!-- after / cpp-expert / so-1642028-arrow-arrow-operator / run 2 -->

**Duration**: 54.7s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
## What's Actually Happening

`-->` is **not** a single operator. It's two tokens parsed as `(x--) > 0`:

1. **Postfix decrement** `x--` — returns the current value of `x`, then decrements it
2. **Greater-than** `>` — compares that returned value against `0`

So `while (x --> 0)` is exactly equivalent to `while ((x--) > 0)`.

---

## Why the Lexer Parses It This Way

The C and C++ standards mandate the **maximal munch rule** (greedy tokenization): the lexer always consumes the longest sequence of characters that forms a valid token.

Reading `-->` left-to-right:
1. `-` + `-` → forms `--` (valid postfix/prefix decrement token)
2. `>` → cannot extend `--`, so it starts a new token: `>`

This is defined in **C++20 [lex.pptoken]/3** (and equivalent sections of every earlier standard):

> "If the input stream has been parsed into preprocessing tokens up to a given character, the next preprocessing token is the longest sequence of characters that could constitute a preprocessing token."

The same rule applies in C (ISO/IEC 9899, §6.4).

---

## Operator Precedence and Evaluation Order

| Operator | Precedence | Associativity |
|---|---|---|
| Postfix `--` | 1 (highest) | left-to-right |
| Relational `>` | 9 | left-to-right |

So `x --> 0` is unambiguously `(x--) > 0`. Post-decrement returns the **old value** and the side effect (actually modifying `x`) is sequenced before the next full expression, so there is no undefined behavior.

Iteration trace for `x = 10`:

```
x=10 → returns 10, x becomes 9  → 10 > 0 → true
x=9  → returns  9, x becomes 8  →  9 > 0 → true
...
x=1  → returns  1, x becomes 0  →  1 > 0 → true
x=0  → returns  0, x becomes -1 →  0 > 0 → false  (loop exits)
```

The body sees `x` already decremented, which is why the output is `9 8 7 ... 0`.

---

## Related Community Jokes

The "goes to" meme spawned a few variations, all legal C/C++:

```cpp
while (x --> 0)   // "goes to" zero
while (0 <-- x)   // "comes from" zero — parses as 0 < (--x)
```

These are purely visual tricks exploiting whitespace insensitivity and operator richness inherited from early C (1970s). There is no `-->` operator; there never was. The behavior is fully standard and well-defined — just deliberately misleading in its spacing.
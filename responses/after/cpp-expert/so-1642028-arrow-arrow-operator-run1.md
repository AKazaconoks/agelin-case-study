<!-- after / cpp-expert / so-1642028-arrow-arrow-operator / run 1 -->

**Duration**: 49.2s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the cpp-expert agent's full explanation:

---

## What Is `x --> 0`?

`-->` is **not a real operator**. It's a coincidence of tokenization — the parser splits it into two separate operators:

```
x  --  >  0
```

...which is parsed as `(x--) > 0`.

---

## The Two Real Operators

1. **Postfix decrement `--`** — returns the current value of `x`, then decrements `x` as a side effect.
2. **Greater-than `>`** — compares the returned value against `0`.

---

## Why the Tokenizer Sees It This Way: The Maximal Munch Rule

C and C++ tokenizers read left-to-right and always form **the longest possible token**. So upon seeing `-->`:

- `--` is consumed first (longest valid token starting there)
- `>` is then consumed as the next token

This is specified in **§5.4 [lex.pptoken]** of the C++ standard: *"the next preprocessing token is the longest sequence of characters that could constitute a preprocessing token."*

---

## Evaluation Semantics

For each loop iteration, `(x--) > 0` works as:
1. Capture the current value of `x` for use in the comparison.
2. **Side effect**: decrement `x` by 1 (sequenced before the loop body runs).
3. Evaluate `captured_value > 0` — if true, execute the body.

The body then prints the **already-decremented** `x`.

---

## Why the Output is `9 8 7 6 5 4 3 2 1 0`

| Iteration | `x` on entry | Comparison (`x_old > 0`) | `x` after decrement | Printed |
|-----------|-------------|--------------------------|---------------------|---------|
| 1         | 10          | `10 > 0` ✓               | 9                   | 9       |
| 2         | 9           | `9 > 0` ✓                | 8                   | 8       |
| ...       | ...         | ...                      | ...                 | ...     |
| 10        | 1           | `1 > 0` ✓                | 0                   | 0       |
| 11        | 0           | `0 > 0` ✗                | (loop exits)        | —       |

---

## All These Are Identical

```cpp
while (x --> 0)    // "goes to" illusion
while (x-- > 0)    // clearer
while ((x--) > 0)  // explicit grouping
```

---

## Standard References

| Rule | Standard Section |
|---|---|
| Maximal munch (tokenization) | §5.4 [lex.pptoken] |
| Postfix decrement semantics | §8.2.6 [expr.post.incr] |
| Relational operators | §8.9 [expr.rel] |
| Sequencing of side effects | §4.6 [intro.execution] |

**Bottom line:** `-->` is pure syntactic coincidence — two real operators written without a space between them. It's valid C and C++ and works identically in both.
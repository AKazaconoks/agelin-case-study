<!-- before / cpp-expert / so-1642028-arrow-arrow-operator / run 2 -->

**Duration**: 47.5s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the cpp-expert agent's answer:

---

## What `-->` Actually Is

The `-->` is **not** a single operator. It's two separate operators parsed by the compiler:

- `--` (post-decrement)
- `>` (greater-than comparison)

So `x --> 0` is exactly equivalent to `(x--) > 0`.

---

## Tokenization: The "Maximal Munch" Rule

The compiler uses the **maximal munch rule** (C++20 [lex.pptoken]/3, same in C): at each point in the source, the longest valid token is consumed. So `-->` is greedily parsed as `--` then `>`, not `-` then `->`.

The whitespace in `x --> 0` is purely cosmetic — the code would behave identically written as `x-->0`.

---

## Why the Output is `9 8 7 6 5 4 3 2 1 0` and Not `10 9 8 ...`

Because post-decrement (`x--`) **returns the old value** and decrements `x` afterward. The comparison sees the old value; the loop body sees the already-decremented one.

| Iteration | `x` entering condition | `x--` returns | `> 0`? | `x` in body | Printed |
|-----------|------------------------|---------------|--------|-------------|---------|
| 1         | 10                     | 10            | true   | 9           | `9`     |
| 2         | 9                      | 9             | true   | 8           | `8`     |
| …         | …                      | …             | …      | …           | …       |
| 10        | 1                      | 1             | true   | 0           | `0`     |
| 11        | 0                      | 0             | **false** | −1       | *(exits)* |

Relevant standard sections:
- **[expr.post.incr]** — post-decrement yields the value before decrement
- **[intro.execution]** — the decrement side-effect is sequenced after the value computation
- **[expr.compound]** — post-decrement has higher precedence than `>`

---

## Fun Variations

**"Goes up to" (`++<`):**
```cpp
int x = 0;
while (x++ < 10)
    printf("%d ", x); // prints 1 2 3 ... 10
```

**Named target:**
```cpp
int y = 3;
while (x --> y) // "x goes to y"
    printf("%d ", x);
```

---

## Bottom Line

`-->` is 100% standard-conformant C and C++. It's a tokenization curiosity: the "maximal munch" rule splits it into `--` and `>`, and operator precedence does the rest. Entertaining, but in production code prefer the explicit form:

```cpp
for (int x = 9; x >= 0; --x)
    printf("%d ", x);
```
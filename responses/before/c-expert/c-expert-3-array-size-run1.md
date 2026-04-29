<!-- before / c-expert / c-expert-3-array-size / run 1 -->

**Duration**: 41.0s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here's the expert answer from the c-expert agent:

---

## How to Determine Array Size in C

### The Standard Technique: `sizeof`

For arrays declared in the current scope:

```c
int arr[] = {1, 2, 3, 4, 5};
size_t len = sizeof(arr) / sizeof(arr[0]);  // 5
```

- `sizeof(arr)` — total bytes of the array
- `sizeof(arr[0])` — bytes of one element
- Dividing gives the element count

A common helper macro:

```c
#define ARRAY_SIZE(arr) (sizeof(arr) / sizeof((arr)[0]))
```

---

### Critical Pitfall: Array Decay in Functions

When you pass an array to a function, it **decays to a pointer** — `sizeof` no longer gives the array size:

```c
void broken(int arr[]) {
    // sizeof(arr) == sizeof(int*), NOT the array!
    size_t wrong = sizeof(arr) / sizeof(arr[0]);
}

// Correct: pass the size explicitly
void correct(int arr[], size_t size) { ... }
```

---

### Dynamic Arrays: Track Size Manually

`sizeof` cannot recover the size of heap-allocated memory:

```c
int *p = malloc(5 * sizeof(int));
// sizeof(p) / sizeof(p[0]) is WRONG — gives pointer size
// You must track `5` yourself
```

---

### Key Rules

| Scenario | Technique |
|---|---|
| Stack array in same scope | `sizeof(arr) / sizeof(arr[0])` |
| Array passed to a function | Pass size as a separate `size_t` parameter |
| `malloc`/`calloc` array | Track size manually |
| Fixed-size declaration `int a[8]` | `sizeof` gives total capacity (8), not initialized count |

The fundamental rule: **`sizeof` only knows array size at compile time, in the scope where the array was declared.** Once it crosses a function boundary or becomes a pointer, the size information is gone.